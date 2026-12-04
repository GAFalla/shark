import type { WorkspaceId } from '#lib/server/shared/ids.ts';

// The signed-in session of the request being handled.

export type CurrentSession = {
	/** Makes this the workspace the session works in, from the next request on. */
	setActiveWorkspace(workspaceId: WorkspaceId): Promise<void>;
};
