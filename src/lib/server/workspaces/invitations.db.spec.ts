import { describe, expect, test } from 'vitest';
import { makeTestApp } from '#lib/server/app-testing.ts';
import type { Database } from '#lib/server/db/index.ts';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { PermanentFailure } from '#lib/server/outbox/index.ts';
import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError, ValidationError } from '#lib/server/shared/errors.ts';
import { AlreadyMemberError } from './index.ts';

// Invitations and members end to end on Postgres: the real use cases, adapters, outbox and
// handler list, with a fake mailer and session, in a transaction that is rolled back.

const setup = (tx: Database, options: { failWith?: Error; now?: () => Date } = {}) =>
	makeTestApp(tx, { failEmailsWith: options.failWith, now: options.now });

describe('invitations', () => {
	test('an invited person gets an email, accepts, and joins with the role given', () =>
		inRolledBackTransaction(async (tx) => {
			const { workspaces, invitationMailer, currentSession, deliver } = setup(tx);
			const ada = await addTestActor(tx, 'Ada');
			const sam = await addTestActor(tx, 'Sam');

			await workspaces.inviteMember(ada, {
				email: sam.email.toUpperCase(),
				role: 'admin',
				locale: 'en'
			});
			// Nothing is sent until the outbox runs, after the command's transaction.
			expect(invitationMailer.sendInvitation).not.toHaveBeenCalled();
			await deliver();
			expect(invitationMailer.sendInvitation).toHaveBeenCalledWith(
				expect.objectContaining({ email: sam.email, workspaceName: ada.workspace.name })
			);

			const [open] = await workspaces.listMyInvitations(sam);
			expect(open).toMatchObject({
				workspaceName: ada.workspace.name,
				inviterName: 'Ada',
				role: 'admin'
			});
			expect(await workspaces.getMyInvitation(sam, { id: open.id })).toMatchObject({
				state: 'open'
			});

			await workspaces.acceptInvitation(sam, { id: open.id });
			expect(currentSession.setActiveWorkspace).toHaveBeenCalledWith(ada.workspace.id);
			expect(await workspaces.listMyInvitations(sam)).toEqual([]);
			expect(await workspaces.getMyInvitation(sam, { id: open.id })).toMatchObject({
				state: 'accepted'
			});

			const { members, invitations } = await workspaces.listMembers(ada);
			expect(members.map(({ name, role }) => ({ name, role }))).toEqual([
				{ name: 'Ada', role: 'owner' },
				{ name: 'Sam', role: 'admin' }
			]);
			expect(invitations).toEqual([]);

			// It cannot be used twice.
			await expect(workspaces.acceptInvitation(sam, { id: open.id })).rejects.toBeInstanceOf(
				ValidationError
			);
		}));

	test('nobody else can see, answer or cancel an invitation', () =>
		inRolledBackTransaction(async (tx) => {
			const { workspaces } = setup(tx);
			const ada = await addTestActor(tx, 'Ada');
			const cid = await addTestActor(tx, 'Cid');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			const { id } = await workspaces.inviteMember(ada, {
				email: 'sam@example.com',
				role: 'member',
				locale: 'en'
			});

			await expect(workspaces.getMyInvitation(cid, { id })).rejects.toBeInstanceOf(NotFoundError);
			await expect(workspaces.acceptInvitation(cid, { id })).rejects.toBeInstanceOf(NotFoundError);
			await expect(workspaces.declineInvitation(cid, { id })).rejects.toBeInstanceOf(NotFoundError);
			// Another workspace's admin cannot find it; a member of its own cannot cancel it.
			await expect(workspaces.cancelInvitation(cid, { id })).rejects.toBeInstanceOf(NotFoundError);
			await expect(workspaces.cancelInvitation(bob, { id })).rejects.toBeInstanceOf(ForbiddenError);
			expect((await workspaces.listMembers(bob)).invitations).toEqual([]);
			expect((await workspaces.listMembers(cid)).invitations).toEqual([]);

			await workspaces.cancelInvitation(ada, { id });
			expect((await workspaces.listMembers(ada)).invitations).toEqual([]);
		}));

	test('inviting someone again renews the invitation; inviting a member is refused', () =>
		inRolledBackTransaction(async (tx) => {
			let now = new Date();
			const { workspaces, invitationMailer, deliver } = setup(tx, { now: () => now });
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });

			const first = await workspaces.inviteMember(ada, {
				email: 'sam@example.com',
				role: 'member',
				locale: 'en'
			});
			now = new Date(now.getTime() + 60_000);
			const again = await workspaces.inviteMember(ada, {
				email: 'Sam@example.com',
				role: 'admin',
				locale: 'en'
			});
			expect(again.id).toBe(first.id);
			expect((await workspaces.listMembers(ada)).invitations).toMatchObject([
				{ email: 'sam@example.com', role: 'admin' }
			]);

			// Only the second email goes out: the first describes an invitation since renewed.
			await deliver();
			expect(invitationMailer.sendInvitation).toHaveBeenCalledTimes(1);
			expect(invitationMailer.sendInvitation).toHaveBeenCalledWith(
				expect.objectContaining({ role: 'admin' })
			);

			await expect(
				workspaces.inviteMember(ada, { email: bob.email, role: 'member', locale: 'en' })
			).rejects.toBeInstanceOf(AlreadyMemberError);
		}));

	test('an email that cannot be delivered marks the invitation and tells the inviter', () =>
		inRolledBackTransaction(async (tx) => {
			const { workspaces, invitationMailer, deliver } = setup(tx, {
				failWith: new PermanentFailure('No such mailbox')
			});
			const ada = await addTestActor(tx, 'Ada');

			await workspaces.inviteMember(ada, {
				email: 'nobody@example.com',
				role: 'member',
				locale: 'en'
			});
			await deliver();

			expect((await workspaces.listMembers(ada)).invitations).toMatchObject([
				{ email: 'nobody@example.com', undeliverable: true }
			]);
			expect(invitationMailer.sendUndeliverableNotice).toHaveBeenCalledWith(
				expect.objectContaining({
					email: 'nobody@example.com',
					inviter: { id: ada.id, name: 'Ada', email: ada.email }
				})
			);
		}));
});

describe('members', () => {
	const roles = async (workspaces: ReturnType<typeof setup>['workspaces'], actor: Actor) =>
		(await workspaces.listMembers(actor)).members.map(({ name, role }) => `${name}:${role}`);

	test('owners change roles and remove people, but a workspace keeps an owner', () =>
		inRolledBackTransaction(async (tx) => {
			const { workspaces } = setup(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			const list = await workspaces.listMembers(ada);
			const adaRow = list.members.find((member) => member.you)!;
			const bobRow = list.members.find((member) => !member.you)!;

			// Ada is the only owner: she can neither step down nor leave, and the page says why.
			expect(adaRow).toMatchObject({ otherRoles: [], canRemove: false, onlyOwner: true });
			expect(bobRow).toMatchObject({ onlyOwner: false });
			await expect(
				workspaces.changeMemberRole(ada, { memberId: adaRow.id, role: 'admin' })
			).rejects.toBeInstanceOf(ForbiddenError);

			await workspaces.changeMemberRole(ada, { memberId: bobRow.id, role: 'owner' });
			expect(await roles(workspaces, ada)).toEqual(['Ada:owner', 'Bob:owner']);

			// With two owners, she can step down.
			expect((await workspaces.listMembers(ada)).members).toMatchObject([
				{ name: 'Ada', onlyOwner: false },
				{ name: 'Bob', onlyOwner: false }
			]);
			await workspaces.changeMemberRole(ada, { memberId: adaRow.id, role: 'member' });
			expect(await roles(workspaces, ada)).toEqual(['Bob:owner', 'Ada:member']);

			const bobAsOwner = { ...bob, workspace: { ...bob.workspace, role: 'owner' as const } };
			await workspaces.removeMember(bobAsOwner, { memberId: adaRow.id });
			expect(await roles(workspaces, bobAsOwner)).toEqual(['Bob:owner']);
		}));

	test("members manage nobody, and nobody reaches another workspace's members", () =>
		inRolledBackTransaction(async (tx) => {
			const { workspaces } = setup(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			const cid = await addTestActor(tx, 'Cid');
			const adaRow = (await workspaces.listMembers(ada)).members.find((member) => member.you)!;

			expect((await workspaces.listMembers(bob)).members).toMatchObject([
				{ name: 'Ada', otherRoles: [], canRemove: false },
				{ name: 'Bob', otherRoles: [], canRemove: false }
			]);
			await expect(workspaces.removeMember(bob, { memberId: adaRow.id })).rejects.toBeInstanceOf(
				ForbiddenError
			);
			await expect(workspaces.removeMember(cid, { memberId: adaRow.id })).rejects.toBeInstanceOf(
				NotFoundError
			);
			expect(await roles(workspaces, cid)).toEqual(['Cid:owner']);
		}));

	test('says who may leave: not the last owner, and not from their only workspace', () =>
		inRolledBackTransaction(async (tx) => {
			const { workspaces } = setup(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			const sam = await addTestActor(tx, 'Sam');
			await workspaces.inviteMember(ada, { email: sam.email, role: 'member', locale: 'en' });
			const [invitation] = await workspaces.listMyInvitations(sam);
			await workspaces.acceptInvitation(sam, { id: invitation.id });
			const samHere: Actor = { ...sam, workspace: { ...ada.workspace, role: 'member' } };

			expect(await workspaces.leaveStatus(ada)).toEqual({
				canLeave: false,
				blocker: 'last-owner'
			});
			expect(await workspaces.leaveStatus(bob)).toEqual({
				canLeave: false,
				blocker: 'only-workspace'
			});
			await expect(workspaces.leaveWorkspace(bob)).rejects.toBeInstanceOf(ForbiddenError);

			// Sam has a workspace of his own to go back to.
			expect(await workspaces.leaveStatus(samHere)).toEqual({ canLeave: true });
			await workspaces.leaveWorkspace(samHere);
			expect(await roles(workspaces, ada)).toEqual(['Ada:owner', 'Bob:member']);
		}));
});
