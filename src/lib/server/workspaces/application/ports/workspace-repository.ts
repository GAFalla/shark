import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Workspace } from '../../domain/workspace.ts';

// The write side: what commands need to change workspaces.

export type WorkspaceRepository = {
	/**
	 * Adds the workspace with this user as its owner, unless the user already belongs to one.
	 * Returns the user's first workspace either way. Atomic: two requests at once cannot both
	 * add one.
	 */
	addFirstFor(userId: UserId, workspace: Workspace): Promise<WorkspaceId>;
};
