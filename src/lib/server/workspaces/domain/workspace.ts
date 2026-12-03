import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { isUuid, type WorkspaceId } from '#lib/server/shared/ids.ts';

// A workspace is where people work together: each user belongs to at least one and works in one
// at a time. Better Auth and the database call it an organization.

export type WorkspaceName = Brand<string, 'WorkspaceName'>;

export type Workspace = {
	readonly id: WorkspaceId;
	readonly name: WorkspaceName;
};

export const WORKSPACE_NAME_MAX_LENGTH = 100;

/** Checks that a value is a workspace id. */
export function workspaceId(value: string): WorkspaceId {
	if (!isUuid(value)) throw new ValidationError('A workspace id must be a UUID');
	return value as WorkspaceId;
}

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

/**
 * A member's role as the app understands it. Better Auth stores roles as text and allows a
 * comma-separated list; the strongest one counts, and anything unknown is a plain member.
 */
export function workspaceRole(stored: string): WorkspaceRole {
	const roles = stored.split(',').map((role) => role.trim());
	if (roles.includes('owner')) return 'owner';
	if (roles.includes('admin')) return 'admin';
	return 'member';
}
