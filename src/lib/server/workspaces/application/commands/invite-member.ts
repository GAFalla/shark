import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import {
	AlreadyMemberError,
	emailAddress,
	invitationExpiry,
	invitationId,
	invitedRole
} from '../../domain/invitation.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/**
 * Invites someone to the actor's workspace by email address. Inviting an address that already
 * has a pending invitation sends it again, with the new role and a new expiry. The email goes
 * out after the transaction commits, through the outbox.
 */
export function makeInviteMember({
	unitOfWork,
	newId,
	now
}: {
	unitOfWork: UnitOfWork<{
		invitationRepository: Pick<
			InvitationRepository,
			'isMemberAddress' | 'pendingTo' | 'add' | 'renew'
		>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
	newId: IdGenerator;
	now: Clock;
}) {
	return async (actor: Actor, input: { email: string; role: string; locale: string }) => {
		demand(actor, 'invitation', 'create');
		const email = emailAddress(input.email);
		const role = invitedRole(input.role);
		const expiresAt = invitationExpiry(now());
		const workspaceId = actor.workspace.id;

		return unitOfWork.run(async ({ invitationRepository, events }) => {
			if (await invitationRepository.isMemberAddress(workspaceId, email)) {
				throw new AlreadyMemberError(`${email} is already a member`);
			}

			const pending = await invitationRepository.pendingTo(workspaceId, email);
			const id = pending?.id ?? invitationId(newId());
			if (pending) {
				await invitationRepository.renew(id, { role, expiresAt, inviterId: actor.id });
			} else {
				await invitationRepository.add({
					id,
					workspaceId,
					email,
					role,
					status: 'pending',
					expiresAt,
					inviterId: actor.id,
					undeliverable: false
				});
			}

			await events.record({
				type: 'workspaces.invitation_sent',
				invitationId: id,
				workspaceId,
				workspaceName: actor.workspace.name,
				email,
				role,
				expiresAt: expiresAt.toISOString(),
				inviter: { id: actor.id, name: actor.name, email: actor.email },
				locale: input.locale
			});
			return { id };
		});
	};
}
