import { m } from '#lib/paraglide/messages.js';

// Workspace roles as people read them.

export type WorkspaceRole = 'owner' | 'admin' | 'member';

/** Every role, strongest first. */
export const workspaceRoles = ['owner', 'admin', 'member'] as const satisfies WorkspaceRole[];

/** The roles someone can be invited with. Ownership is given later, by changing a role. */
export const invitedRoles = ['admin', 'member'] as const satisfies WorkspaceRole[];

/** A role's name, such as "Admin". */
export function roleName(role: WorkspaceRole) {
	return { owner: m.role_owner, admin: m.role_admin, member: m.role_member }[role]();
}
