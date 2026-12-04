import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { EmailAddress, InvitationId, InvitedRole } from './invitation.ts';

// What happens in workspaces that something else reacts to. Each event carries what its
// handlers need, so they do not have to look it up, and the language to write to people in.

type Inviter = { readonly id: UserId; readonly name: string; readonly email: string };

/** Someone was invited to a workspace, or invited again, renewing the invitation. */
export type InvitationSent = {
	readonly type: 'workspaces.invitation_sent';
	readonly invitationId: InvitationId;
	readonly workspaceId: WorkspaceId;
	readonly workspaceName: string;
	readonly email: EmailAddress;
	readonly role: InvitedRole;
	/** ISO 8601. */
	readonly expiresAt: string;
	readonly inviter: Inviter;
	/** The inviter's language, used for the invitation email. */
	readonly locale: string;
};

/** The invitation email could not be delivered. */
export type InvitationUndeliverable = {
	readonly type: 'workspaces.invitation_undeliverable';
	readonly invitationId: InvitationId;
	readonly workspaceName: string;
	readonly email: EmailAddress;
	readonly inviter: Inviter;
	readonly locale: string;
};

export type WorkspaceEvent = InvitationSent | InvitationUndeliverable;
