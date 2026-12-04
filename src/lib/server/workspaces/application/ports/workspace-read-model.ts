import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';

// The read side: what queries need to show workspaces and memberships.

/** A user's place in one workspace. */
export type Membership = {
	readonly workspace: { readonly id: WorkspaceId; readonly name: string };
	readonly role: WorkspaceRole;
};

export type WorkspaceReadModel = {
	/** The user's membership of this workspace, if they are a member. */
	membership(userId: UserId, workspaceId: WorkspaceId): Promise<Membership | undefined>;
	/** The workspace the user joined first. */
	firstMembership(userId: UserId): Promise<Membership | undefined>;
	/** Every workspace the user belongs to, by name. */
	listFor(userId: UserId): Promise<Membership[]>;
	/** How many owners the workspace has. */
	ownerCount(workspaceId: WorkspaceId): Promise<number>;
};
