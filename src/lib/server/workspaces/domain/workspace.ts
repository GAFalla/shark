import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import type { WorkspaceId } from '#lib/server/shared/ids.ts';

export { workspaceRole } from '#lib/server/shared/actor.ts';
export { workspaceId } from '#lib/server/shared/ids.ts';

// A workspace is where people work together: each user belongs to at least one and works in one
// at a time. Better Auth and the database call it an organization.

export type WorkspaceName = Brand<string, 'WorkspaceName'>;

export type Workspace = {
	readonly id: WorkspaceId;
	readonly name: WorkspaceName;
};

export const WORKSPACE_NAME_MAX_LENGTH = 100;

/** Checks a workspace name against the rules, and trims it. */
export function workspaceName(value: string): WorkspaceName {
	const name = value.trim();
	if (!name) throw new ValidationError('A workspace needs a name');
	if (name.length > WORKSPACE_NAME_MAX_LENGTH) {
		throw new ValidationError(
			`A workspace name cannot be longer than ${WORKSPACE_NAME_MAX_LENGTH}`
		);
	}
	return name as WorkspaceName;
}
