import { describe, expect, test, vi } from 'vitest';
import { NotFoundError, ValidationError } from '#lib/server/shared/errors.ts';
import {
	fakeEventRecorder,
	fakeUnitOfWork,
	testActor,
	workspaceB
} from '#lib/server/shared/testing.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { emailAddress, type Invitation } from '../../domain/invitation.ts';
import type { Member } from '../../domain/member.ts';
import { makeAcceptInvitation } from './accept-invitation.ts';

const sam = testActor('Sam');
const id = '01a23c2d-0000-7000-8000-000000000001';
const newMemberId = '01a23c2d-0000-7000-8000-000000000009';
const now = new Date('2026-12-01T12:00:00Z');

const invitation = (changes: Partial<Invitation> = {}): Invitation => ({
	id: id as Invitation['id'],
	workspaceId: workspaceB,
	email: emailAddress(sam.email),
	role: 'admin',
	status: 'pending',
	expiresAt: new Date('2026-12-08T12:00:00Z'),
	inviterId: 'ada' as Invitation['inviterId'],
	undeliverable: false,
	...changes
});

function setup(
	found: Invitation | undefined,
	{ existing, closes = true } = {} as { existing?: Member; closes?: boolean }
) {
	const invitationRepository = {
		get: vi.fn(() => Promise.resolve(found)),
		close: vi.fn(() => Promise.resolve(closes))
	};
	const memberRepository = {
		getByUser: vi.fn(() => Promise.resolve(existing)),
		add: vi.fn(() => Promise.resolve())
	};
	const currentSession = { setActiveWorkspace: vi.fn(() => Promise.resolve()) };
	const events = fakeEventRecorder<WorkspaceEvent>();
	const acceptInvitation = makeAcceptInvitation({
		unitOfWork: fakeUnitOfWork({ invitationRepository, memberRepository, events }),
		currentSession,
		newId: () => newMemberId,
		now: () => now
	});
	return {
		acceptInvitation,
		invitationRepository,
		memberRepository,
		currentSession,
		events: events.events
	};
}

describe('accepting an invitation', () => {
	test('joins its workspace with its role, and switches to it', async () => {
		const { acceptInvitation, invitationRepository, memberRepository, currentSession, events } =
			setup(invitation());

		await acceptInvitation(sam, { id });

		expect(invitationRepository.close).toHaveBeenCalledWith(id, 'accepted');
		expect(memberRepository.add).toHaveBeenCalledWith({
			id: newMemberId,
			workspaceId: workspaceB,
			userId: sam.id,
			role: 'admin'
		});
		expect(currentSession.setActiveWorkspace).toHaveBeenCalledWith(workspaceB);
		expect(events).toEqual([
			{
				type: 'workspaces.invitation_accepted',
				invitationId: id,
				workspaceId: workspaceB,
				role: 'admin',
				joined: true,
				actor: { id: sam.id, name: 'Sam' }
			}
		]);
	});

	test('keeps the role of someone who is already a member', async () => {
		const existing = { role: 'owner' } as Member;
		const { acceptInvitation, memberRepository } = setup(invitation(), { existing });
		await acceptInvitation(sam, { id });
		expect(memberRepository.add).not.toHaveBeenCalled();
	});

	test('is not found for anyone else, as if it did not exist', async () => {
		const { acceptInvitation, currentSession } = setup(invitation());
		await expect(acceptInvitation(testActor('Cid'), { id })).rejects.toBeInstanceOf(NotFoundError);
		await expect(setup(undefined).acceptInvitation(sam, { id })).rejects.toBeInstanceOf(
			NotFoundError
		);
		expect(currentSession.setActiveWorkspace).not.toHaveBeenCalled();
	});

	test('is refused once expired, answered, or answered by another request first', async () => {
		for (const { found, closes } of [
			{ found: invitation({ expiresAt: now }), closes: true },
			{ found: invitation({ status: 'canceled' }), closes: true },
			{ found: invitation(), closes: false }
		]) {
			const { acceptInvitation, memberRepository } = setup(found, { closes });
			await expect(acceptInvitation(sam, { id })).rejects.toBeInstanceOf(ValidationError);
			expect(memberRepository.add).not.toHaveBeenCalled();
		}
	});
});
