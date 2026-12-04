import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { EmailAddress, InvitationId, InvitedRole } from './invitation.ts';

// What happens in workspaces that something else reacts to: emails, and the audit log (see
// src/lib/server/event-handlers.ts). Each event carries what its handlers need, including
// people's names as they were at the time, so nothing has to be looked up afterwards.

/** Someone, by id and by their name when it happened. */
export type Person = { readonly id: UserId; readonly name: string };

/** Someone created a workspace, or was given their first one, and owns it. */
export type WorkspaceCreated = {
	readonly type: 'workspaces.workspace_created';
	readonly workspaceId: WorkspaceId;
	readonly workspaceName: string;
	readonly actor: Person;
};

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
	readonly inviter: Person & { readonly email: string };
	/** The inviter's language, used for the invitation email. */
	readonly locale: string;
};

/** The invitation email could not be delivered. */
export type InvitationUndeliverable = {
	readonly type: 'workspaces.invitation_undeliverable';
	readonly invitationId: InvitationId;
	readonly workspaceId: WorkspaceId;
	readonly workspaceName: string;
	readonly email: EmailAddress;
	readonly inviter: Person & { readonly email: string };
	readonly locale: string;
};

/** Someone who manages the workspace cancelled an invitation. */
export type InvitationCanceled = {
	readonly type: 'workspaces.invitation_canceled';
	readonly invitationId: InvitationId;
	readonly workspaceId: WorkspaceId;
	readonly email: EmailAddress;
	readonly actor: Person;
};

/** The invited person accepted. `joined` is false if they were already a member. */
export type InvitationAccepted = {
	readonly type: 'workspaces.invitation_accepted';
	readonly invitationId: InvitationId;
	readonly workspaceId: WorkspaceId;
	readonly role: InvitedRole;
	readonly joined: boolean;
	readonly actor: Person;
};

/** The invited person declined. */
export type InvitationDeclined = {
	readonly type: 'workspaces.invitation_declined';
	readonly invitationId: InvitationId;
	readonly workspaceId: WorkspaceId;
	readonly actor: Person;
};

/** A member was given another role. */
export type MemberRoleChanged = {
	readonly type: 'workspaces.member_role_changed';
	readonly workspaceId: WorkspaceId;
	readonly member: Person;
	readonly from: WorkspaceRole;
	readonly to: WorkspaceRole;
	readonly actor: Person;
};

/** Someone who manages the workspace removed a member. */
export type MemberRemoved = {
	readonly type: 'workspaces.member_removed';
	readonly workspaceId: WorkspaceId;
	readonly member: Person;
	readonly role: WorkspaceRole;
	readonly actor: Person;
};

/** A member left the workspace. */
export type MemberLeft = {
	readonly type: 'workspaces.member_left';
	readonly workspaceId: WorkspaceId;
	readonly role: WorkspaceRole;
	readonly actor: Person;
};

export type WorkspaceEvent =
	| WorkspaceCreated
	| InvitationSent
	| InvitationUndeliverable
	| InvitationCanceled
	| InvitationAccepted
	| InvitationDeclined
	| MemberRoleChanged
	| MemberRemoved
	| MemberLeft;
