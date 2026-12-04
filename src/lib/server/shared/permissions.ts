import type { Actor, WorkspaceRole } from './actor.ts';
import { ForbiddenError } from './errors.ts';

// What someone may do in a workspace. Permissions are resource:action pairs, and each workspace
// role is a bundle of them. Use cases check them with `can` or `demand`; the route guard checks
// them for pages (src/lib/server/page-permissions.ts); and Better Auth's organization plugin is
// built from the same lists (src/lib/server/auth.ts), so its member and invitation operations
// follow the same rules.

/**
 * Every resource and what can be done to it. The first four are Better Auth's own, with its
 * action names; its organization plugin checks them. The rest are the app's.
 */
export const permissions = {
	organization: ['update', 'delete'],
	member: ['create', 'update', 'delete'],
	invitation: ['create', 'cancel'],
	ac: ['create', 'read', 'update', 'delete'],
	note: ['read', 'create', 'deleteOwn', 'deleteAny'],
	audit: ['read']
} as const;

export type Resource = keyof typeof permissions;
export type Action<R extends Resource = Resource> = (typeof permissions)[R][number];

/** A single permission, such as `['note', 'deleteAny']`. */
export type Permission = { [R in Resource]: readonly [R, Action<R>] }[Resource];

/** A bundle of permissions: for each resource, the actions allowed. */
export type Grants = { readonly [R in Resource]?: readonly Action<R>[] };

/**
 * What each workspace role may do. Owners may do everything; admins everything but delete the
 * workspace; members use it. A new resource needs a line in each role it belongs to.
 */
export const roleGrants = {
	owner: permissions,
	admin: {
		organization: ['update'],
		member: ['create', 'update', 'delete'],
		invitation: ['create', 'cancel'],
		ac: ['create', 'read', 'update', 'delete'],
		note: ['read', 'create', 'deleteOwn', 'deleteAny'],
		audit: ['read']
	},
	member: {
		ac: ['read'],
		note: ['read', 'create', 'deleteOwn']
	}
} as const satisfies Record<WorkspaceRole, Grants>;

/** Whether the actor's role in their current workspace allows this. */
export function can<R extends Resource>(actor: Actor, resource: R, action: Action<R>): boolean {
	const allowed: Grants = roleGrants[actor.workspace.role];
	return (allowed[resource] as readonly string[] | undefined)?.includes(action) ?? false;
}

/** `can`, for a permission held as one value, such as an entry in a list. */
export function allows(actor: Actor, [resource, action]: Permission): boolean {
	return can(actor, resource, action);
}

/** Throws a ForbiddenError (403) unless the actor's role allows this. */
export function demand<R extends Resource>(actor: Actor, resource: R, action: Action<R>) {
	if (!can(actor, resource, action)) {
		throw new ForbiddenError(`A ${actor.workspace.role} may not ${action} ${resource}`);
	}
}
