import type { Brand } from './brand.ts';
import type { UserId, WorkspaceId } from './ids.ts';

// Who is asking, and in which workspace. Every use case takes the actor as its first argument
// and decides what that actor may see or change. src/hooks.server.ts builds it once per request.

/** A role in a workspace. Owners and admins run it; members use it. */
export type WorkspaceRole = 'owner' | 'admin' | 'member';

/** The workspace an actor is working in, and their role there. */
export type ActorWorkspace = {
	readonly id: WorkspaceId;
	readonly name: string;
	readonly role: WorkspaceRole;
};

/** A signed-in person, working in one of their workspaces. */
export type Actor = {
	readonly id: UserId;
	readonly name: string;
	readonly email: string;
	/** Roles across the whole site. STAFF_ROLE makes someone staff. */
	readonly siteRoles: readonly string[];
	readonly workspace: ActorWorkspace;
};

/**
 * An actor who has been checked to be staff: one of the people who run the app, across every
 * workspace. Not the same as a workspace's admins. Only `asStaff` in src/lib/server/access.ts
 * produces one; never cast to it. Staff-only use cases take a `StaffActor`, so code that holds a
 * plain `Actor` cannot call them: it fails type-check.
 */
export type StaffActor = Brand<Actor, 'StaffActor'>;

/** The site-wide role that makes someone staff: Better Auth's admin plugin calls it "admin". */
export const STAFF_ROLE = 'admin';

/** A user's site-wide roles, from Better Auth's `role` column, which may list several. */
export function siteRoles(stored: string | null | undefined): string[] {
	return stored?.split(',').map((role) => role.trim()) ?? [];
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
