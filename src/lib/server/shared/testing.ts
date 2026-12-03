import type { Actor, WorkspaceRole } from './actor.ts';
import type { UserId, WorkspaceId } from './ids.ts';

// Actors for use case tests, which need no database.

export const workspaceA = '01a23c2d-0000-7000-8000-00000000000a' as WorkspaceId;
export const workspaceB = '01a23c2d-0000-7000-8000-00000000000b' as WorkspaceId;

/** An actor named `name`, working in `workspace` with `role`. */
export function testActor(
	name: string,
	role: WorkspaceRole = 'member',
	workspace: WorkspaceId = workspaceA
): Actor {
	return {
		id: name.toLowerCase() as UserId,
		name,
		email: `${name.toLowerCase()}@example.com`,
		siteRoles: [],
		workspace: { id: workspace, name: 'Workspace', role }
	};
}
