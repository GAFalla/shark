import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type {
	EmailAddress,
	Invitation,
	InvitationId,
	InvitationStatus
} from '../../domain/invitation.ts';

// The write side for invitations: what commands need to change them, and to read what they
// decide on.

export type InvitationRepository = {
	/** The invitation, whichever workspace it is for. Only for checks that come after. */
	get(id: InvitationId): Promise<Invitation | undefined>;
	/** The invitation, if it belongs to this workspace. */
	getInWorkspace(workspaceId: WorkspaceId, id: InvitationId): Promise<Invitation | undefined>;
	/** The workspace's pending invitation to this address, if there is one. */
	pendingTo(workspaceId: WorkspaceId, email: EmailAddress): Promise<Invitation | undefined>;
	/** Whether a member of the workspace has this address. */
	isMemberAddress(workspaceId: WorkspaceId, email: EmailAddress): Promise<boolean>;
	add(invitation: Invitation): Promise<void>;
	/** Sends a pending invitation again: a new role, expiry and inviter, and delivery not failed. */
	renew(
		id: InvitationId,
		changes: Pick<Invitation, 'role' | 'expiresAt' | 'inviterId'>
	): Promise<void>;
	/**
	 * Moves a pending invitation to its final status. Returns false if it was no longer pending,
	 * which, inside a transaction, also means someone else answered it first.
	 */
	close(id: InvitationId, status: Exclude<InvitationStatus, 'pending'>): Promise<boolean>;
	markUndeliverable(id: InvitationId): Promise<void>;
};
