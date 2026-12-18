import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import { can } from '#lib/server/shared/permissions.ts';
import { canCancelInvitation } from '../../domain/invitation-policy.ts';
import { workspaceRoles } from '../../domain/member.ts';
import { canChangeRole, canRemoveMember } from '../../domain/member-policy.ts';
import type { InvitationReadModel } from '../ports/invitation-read-model.ts';
import type { MemberReadModel } from '../ports/member-read-model.ts';

/**
 * The actor's workspace's members, and its open invitations if the actor may manage them, with
 * what the actor may do to each.
 */
export function makeListMembers({
	memberReadModel,
	invitationReadModel,
	now
}: {
	memberReadModel: Pick<MemberReadModel, 'listInWorkspace'>;
	invitationReadModel: Pick<InvitationReadModel, 'openInWorkspace'>;
	now: Clock;
}) {
	return async (actor: Actor) => {
		const workspaceId = actor.workspace.id;
		const canInvite = can(actor, 'invitation', 'create');
		const [members, invitations] = await Promise.all([
			memberReadModel.listInWorkspace(workspaceId),
			canInvite || can(actor, 'invitation', 'cancel')
				? invitationReadModel.openInWorkspace(workspaceId, now())
				: []
		]);
		const owners = members.filter((member) => member.role === 'owner').length;

		return {
			canInvite,
			members: members.map(({ id, userId, name, email, role }) => {
				const member = { id, workspaceId, userId, role };
				return {
					id,
					name,
					email,
					role,
					you: userId === actor.id,
					/** The roles the actor may give them instead of theirs. */
					otherRoles: workspaceRoles.filter(
						(to) => to !== role && canChangeRole(actor, member, to, owners)
					),
					canRemove: canRemoveMember(actor, member, owners),
					/** Their own role, which they cannot give up until someone else is an owner. */
					onlyOwner: userId === actor.id && role === 'owner' && owners === 1
				};
			}),
			invitations: invitations.map((invitation) => ({
				id: invitation.id,
				email: invitation.email,
				role: invitation.role,
				expiresAt: invitation.expiresAt,
				undeliverable: invitation.undeliverable,
				inviterName: invitation.inviterName,
				canCancel: canCancelInvitation(actor, invitation)
			}))
		};
	};
}
