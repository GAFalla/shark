import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { InvitationSent, WorkspaceEvent } from '../../domain/events.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/**
 * Reacts to the outbox giving up on an invitation email. The invitation is marked, so the
 * members page says it did not arrive, and `InvitationUndeliverable` is recorded, so the inviter
 * is told.
 */
export function makeMarkInvitationUndeliverable({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		invitationRepository: Pick<InvitationRepository, 'get' | 'markUndeliverable'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
}) {
	return (sent: InvitationSent) =>
		unitOfWork.run(async ({ invitationRepository, events }) => {
			const invitation = await invitationRepository.get(sent.invitationId);
			// Nobody is waiting on one that has been answered or cancelled since.
			if (invitation?.status !== 'pending') return;

			await invitationRepository.markUndeliverable(invitation.id);
			await events.record({
				type: 'workspaces.invitation_undeliverable',
				invitationId: invitation.id,
				workspaceId: sent.workspaceId,
				workspaceName: sent.workspaceName,
				email: invitation.email,
				inviter: sent.inviter,
				locale: sent.locale
			});
		});
}
