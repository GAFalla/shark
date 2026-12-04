import { describe, expect, test, vi } from 'vitest';
import { ForbiddenError, ValidationError } from '#lib/server/shared/errors.ts';
import { fakeEventRecorder, fakeUnitOfWork, testActor } from '#lib/server/shared/testing.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { AlreadyMemberError, type Invitation } from '../../domain/invitation.ts';
import { makeInviteMember } from './invite-member.ts';

const ada = testActor('Ada', 'admin');
const id = '01a23c2d-0000-7000-8000-000000000001';
const now = () => new Date('2026-12-01T12:00:00Z');

function setup({
	member = false,
	pending
}: { member?: boolean; pending?: Partial<Invitation> } = {}) {
	const invitationRepository = {
		isMemberAddress: vi.fn(() => Promise.resolve(member)),
		pendingTo: vi.fn(() => Promise.resolve(pending as Invitation | undefined)),
		add: vi.fn(() => Promise.resolve()),
		renew: vi.fn(() => Promise.resolve())
	};
	const events = fakeEventRecorder<WorkspaceEvent>();
	const inviteMember = makeInviteMember({
		unitOfWork: fakeUnitOfWork({ invitationRepository, events }),
		newId: () => id,
		now
	});
	return { inviteMember, invitationRepository, events: events.events };
}

describe('inviting someone', () => {
	test('adds a pending invitation and records that it was sent', async () => {
		const { inviteMember, invitationRepository, events } = setup();

		await inviteMember(ada, { email: ' Sam@Example.com', role: 'member', locale: 'en' });

		expect(invitationRepository.add).toHaveBeenCalledWith({
			id,
			workspaceId: ada.workspace.id,
			email: 'sam@example.com',
			role: 'member',
			status: 'pending',
			expiresAt: new Date('2026-12-08T12:00:00Z'),
			inviterId: ada.id,
			undeliverable: false
		});
		expect(events).toEqual([
			{
				type: 'workspaces.invitation_sent',
				invitationId: id,
				workspaceId: ada.workspace.id,
				workspaceName: ada.workspace.name,
				email: 'sam@example.com',
				role: 'member',
				expiresAt: '2026-12-08T12:00:00.000Z',
				inviter: { id: ada.id, name: 'Ada', email: ada.email },
				locale: 'en'
			}
		]);
	});

	test('sends a pending invitation again instead of adding another', async () => {
		const pendingId = '01a23c2d-0000-7000-8000-000000000002';
		const { inviteMember, invitationRepository, events } = setup({
			pending: { id: pendingId as Invitation['id'] }
		});

		await inviteMember(ada, { email: 'sam@example.com', role: 'admin', locale: 'en' });

		expect(invitationRepository.add).not.toHaveBeenCalled();
		expect(invitationRepository.renew).toHaveBeenCalledWith(pendingId, {
			role: 'admin',
			expiresAt: new Date('2026-12-08T12:00:00Z'),
			inviterId: ada.id
		});
		expect(events).toMatchObject([{ invitationId: pendingId, role: 'admin' }]);
	});

	test('refuses an address that already belongs to a member', async () => {
		const { inviteMember, events } = setup({ member: true });
		await expect(
			inviteMember(ada, { email: 'sam@example.com', role: 'member', locale: 'en' })
		).rejects.toBeInstanceOf(AlreadyMemberError);
		expect(events).toEqual([]);
	});

	test('needs the permission, a real address and a role one can be invited with', async () => {
		const { inviteMember } = setup();
		const input = { email: 'sam@example.com', role: 'member', locale: 'en' };
		await expect(inviteMember(testActor('Mo'), input)).rejects.toBeInstanceOf(ForbiddenError);
		await expect(inviteMember(ada, { ...input, email: 'sam' })).rejects.toBeInstanceOf(
			ValidationError
		);
		await expect(inviteMember(ada, { ...input, role: 'owner' })).rejects.toBeInstanceOf(
			ValidationError
		);
	});
});
