import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Invitation } from '../../domain/invitation.ts';

// The read side for invitations: what the members page, the home page and the invitation page
// show.

/** An invitation with the names a screen shows beside it. */
export type InvitationWithNames = Invitation & {
	readonly workspaceName: string;
	readonly inviterName: string;
};

export type InvitationReadModel = {
	/** The workspace's pending invitations that have not expired, newest first. */
	openInWorkspace(workspaceId: WorkspaceId, now: Date): Promise<InvitationWithNames[]>;
	/** Pending invitations to this address that have not expired, from any workspace. */
	openTo(email: string, now: Date): Promise<InvitationWithNames[]>;
	/** One invitation, whatever its state. */
	get(id: Invitation['id']): Promise<InvitationWithNames | undefined>;
};
