import { eq } from 'drizzle-orm';
import { describe, expect, test } from 'vitest';
import { makeTestApp } from '#lib/server/app-testing.ts';
import { auditEntry, user } from '#lib/server/db/schema.ts';
import { acrossWorkspaces } from '#lib/server/db/scope.ts';
import { addTestActor, addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { auditEntryId } from './domain/audit-entry.ts';
import { makeAudit } from './index.ts';
import { makeDrizzleAuditEntryRepository } from './infrastructure/drizzle-audit-entry-repository.ts';

// The audit log on Postgres, fed by the real handler list from what workspaces record.

/** `actor` as a member of `workspace` with `role`, as the hook would build them there. */
const inWorkspace = (
	actor: Actor,
	workspace: Actor['workspace'],
	role: Actor['workspace']['role']
) => ({
	...actor,
	workspace: { ...workspace, role }
});

describe('the audit log', () => {
	test("records what happens to a workspace's members, for those who run it", () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx);
			const ada = await addTestActor(tx, 'Ada');
			const sam = await addTestActor(tx, 'Sam');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });

			await app.workspaces.inviteMember(ada, { email: sam.email, role: 'admin', locale: 'en' });
			const [invitation] = await app.workspaces.listMyInvitations(sam);
			await app.workspaces.acceptInvitation(sam, { id: invitation.id });
			const samHere = inWorkspace(sam, ada.workspace, 'admin');
			const samRow = (await app.workspaces.listMembers(ada)).members.find(
				(member) => member.name === 'Sam'
			)!;
			await app.workspaces.changeMemberRole(ada, { memberId: samRow.id, role: 'member' });
			const cancelled = await app.workspaces.inviteMember(ada, {
				email: 'cid@example.com',
				role: 'member',
				locale: 'en'
			});
			await app.workspaces.cancelInvitation(ada, { id: cancelled.id });
			await app.workspaces.leaveWorkspace(inWorkspace(samHere, ada.workspace, 'member'));

			// Nothing is logged until the outbox runs, after each command's transaction.
			expect((await app.audit.listAuditLog(ada)).entries).toEqual([]);
			await app.deliver();

			const log = (await app.audit.listAuditLog(ada)).entries;
			// Events from one transaction share a time, so compare without order.
			expect(
				log.map(({ actorName, action, subject, role, previousRole }) => ({
					actorName,
					action,
					subject,
					role,
					previousRole
				}))
			).toEqual(
				expect.arrayContaining([
					{
						actorName: 'Ada',
						action: 'invitation.sent',
						subject: sam.email,
						role: 'admin',
						previousRole: null
					},
					{
						actorName: 'Sam',
						action: 'member.joined',
						subject: null,
						role: 'admin',
						previousRole: null
					},
					{
						actorName: 'Ada',
						action: 'member.role_changed',
						subject: 'Sam',
						role: 'member',
						previousRole: 'admin'
					},
					{
						actorName: 'Ada',
						action: 'invitation.sent',
						subject: 'cid@example.com',
						role: 'member',
						previousRole: null
					},
					{
						actorName: 'Ada',
						action: 'invitation.canceled',
						subject: 'cid@example.com',
						role: null,
						previousRole: null
					},
					{
						actorName: 'Sam',
						action: 'member.left',
						subject: null,
						role: null,
						previousRole: 'member'
					}
				])
			);
			expect(log).toHaveLength(6);

			// Members do not see it, and no other workspace's log has any of it.
			await expect(app.audit.listAuditLog(bob)).rejects.toBeInstanceOf(ForbiddenError);
			expect((await app.audit.listAuditLog(sam)).entries).toEqual([]);
		}));

	test('a new workspace starts its log with its creation, once', () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx);
			// Someone who has just signed up, and has no workspace yet.
			const dee = await addTestUser(tx, 'Dee');

			const workspaceId = await app.workspaces.addFirstWorkspace(dee, { name: "Dee's place" });
			await app.workspaces.addFirstWorkspace(dee, { name: 'Not added' });
			await app.deliver();

			const owner: Actor = {
				...dee,
				siteRoles: [],
				workspace: { id: workspaceId, name: "Dee's place", role: 'owner' }
			};
			expect((await app.audit.listAuditLog(owner)).entries).toMatchObject([
				{ actorName: 'Dee', action: 'workspace.created', subject: "Dee's place" }
			]);
		}));
});

describe('an audit entry', () => {
	const entry = (workspaceId: Actor['workspace']['id'], actor: Actor | null) => ({
		id: auditEntryId(newUuid()),
		workspaceId,
		eventId: newUuid(),
		occurredAt: new Date(),
		actor: actor && { id: actor.id, name: actor.name },
		action: 'member.left' as const,
		subject: null,
		role: null,
		previousRole: null
	});

	test('is added once per event, however often its handler runs', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleAuditEntryRepository(tx);
			const ada = await addTestActor(tx, 'Ada');
			const first = entry(ada.workspace.id, ada);

			await repository.add(first);
			await repository.add({ ...first, id: auditEntryId(newUuid()) });

			expect((await makeAudit({ db: tx, newId: newUuid }).listAuditLog(ada)).entries).toHaveLength(
				1
			);
		}));

	test('keeps the name of someone whose account has gone, and is skipped for a gone workspace', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleAuditEntryRepository(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			await tx.delete(user).where(eq(user.id, bob.id));

			await repository.add(entry(ada.workspace.id, bob));
			await repository.add(entry(newUuid() as Actor['workspace']['id'], ada));

			const log = (await makeAudit({ db: tx, newId: newUuid }).listAuditLog(ada)).entries;
			expect(log).toMatchObject([{ actorName: 'Bob' }]);
			const rows = await acrossWorkspaces(tx, (scoped) =>
				scoped.select({ actorId: auditEntry.actorId }).from(auditEntry)
			);
			expect(rows.filter((row) => row.actorId === bob.id)).toEqual([]);
		}));
});
