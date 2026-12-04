import type { Actor } from '#lib/server/shared/actor.ts';
import { can } from '#lib/server/shared/permissions.ts';
import { isAddressedTo, type Invitation } from './invitation.ts';

// Who may do what with an invitation.

/**
 * Whether the actor may see and answer the invitation: it must be addressed to their email
 * address, which they have proved is theirs by confirming it before they could sign in.
 */
export function isInvitee(actor: Actor, invitation: Invitation) {
	return isAddressedTo(invitation, actor.email);
}

/** Whether the actor may cancel the invitation: one of their workspace's, if their role allows. */
export function canCancelInvitation(actor: Actor, invitation: Invitation) {
	return invitation.workspaceId === actor.workspace.id && can(actor, 'invitation', 'cancel');
}
