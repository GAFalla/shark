import { describe, expect, test, vi } from 'vitest';
import { fakeEventRecorder, fakeUnitOfWork, workspaceA } from '#lib/server/shared/testing.ts';
import type { InvitationSent, WorkspaceEvent } from '../../domain/events.ts';
import { emailAddress, type Invitation } from '../../domain/invitation.ts';
import { makeMarkInvitationUndeliverable } from './mark-invitation-undeliverable.ts';

const invitationId = '01a23c2d-0000-7000-8000-000000000001' as Invitation['id'];
const inviter = { id: 'ada', name: 'Ada', email: 'ada@example.com' } as InvitationSent['inviter'];

const sent = {
	type: 'workspaces.invitation_sent',
	invitationId,
	workspaceId: workspaceA,
	workspaceName: 'Acme',
	email: emailAddress('sam@example.com'),
	role: 'member',
	expiresAt: '2026-12-08T12:00:00.000Z',
	inviter,
	locale: 'en'
} as InvitationSent;

function setup(status: Invitation['status']) {
	const invitationRepository = {
		get: () => Promise.resolve({ id: invitationId, email: sent.email, status } as Invitation),
		markUndeliverable: vi.fn(() => Promise.resolve())
	};
	const events = fakeEventRecorder<WorkspaceEvent>();
	const mark = makeMarkInvitationUndeliverable({
		unitOfWork: fakeUnitOfWork({ invitationRepository, events })
	});
	return { mark, invitationRepository, events: events.events };
}

describe('when an invitation email cannot be delivered', () => {
	test('the invitation is marked, and the inviter is to be told', async () => {
		const { mark, invitationRepository, events } = setup('pending');
		await mark(sent);
		expect(invitationRepository.markUndeliverable).toHaveBeenCalledWith(invitationId);
		expect(events).toEqual([
			{
				type: 'workspaces.invitation_undeliverable',
				invitationId,
				workspaceId: workspaceA,
				workspaceName: 'Acme',
				email: 'sam@example.com',
				inviter,
				locale: 'en'
			}
		]);
	});

	test('nothing happens if it has been answered or cancelled since', async () => {
		const { mark, invitationRepository, events } = setup('canceled');
		await mark(sent);
		expect(invitationRepository.markUndeliverable).not.toHaveBeenCalled();
		expect(events).toEqual([]);
	});
});
