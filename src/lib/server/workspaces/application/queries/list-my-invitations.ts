import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import type { InvitationReadModel } from '../ports/invitation-read-model.ts';

/** The open invitations addressed to the actor, from any workspace. */
export function makeListMyInvitations({
	invitationReadModel,
	now
}: {
	invitationReadModel: Pick<InvitationReadModel, 'openTo'>;
	now: Clock;
}) {
	return async (actor: Actor) => {
		const invitations = await invitationReadModel.openTo(actor.email, now());
		return invitations.map(({ id, workspaceName, inviterName, role, expiresAt }) => ({
			id,
			workspaceName,
			inviterName,
			role,
			expiresAt
		}));
	};
}
