import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Workspace } from '../../domain/workspace.ts';

// The write side: what commands need to change workspaces, and to read what they decide on.

export type WorkspaceRepository = {
	/**
	 * Adds the workspace with this user as its owner, unless the user already belongs to one.
	 * Returns the user's first workspace either way, and whether it was just added. Atomic: two
	 * requests at once cannot both add one.
	 */
	addFirstFor(userId: UserId, workspace: Workspace): Promise<{ id: WorkspaceId; added: boolean }>;
	/** Adds a workspace with this user as its owner. */
	addWithOwner(userId: UserId, workspace: Workspace): Promise<void>;
	/** Deletes those of these workspaces that have no members, with everything in them. */
	deleteIfEmpty(workspaceIds: readonly WorkspaceId[]): Promise<void>;
	/** Whether the user belongs to the workspace. */
	isMember(userId: UserId, workspaceId: WorkspaceId): Promise<boolean>;
};
