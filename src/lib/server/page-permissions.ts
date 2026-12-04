import type { Actor } from '#lib/server/shared/actor.ts';
import { allows, type Permission } from '#lib/server/shared/permissions.ts';

// What someone needs, in their current workspace, to open each section of src/routes/(app)/.
// The route guard in src/hooks.server.ts checks it before a page renders. It only decides who
// sees a page: the use cases behind it check permissions again for the data, and remote
// functions are reached without the guard.
//
// Every folder directly in src/routes/(app)/ must be listed; page-permissions.spec.ts fails if
// one is not, and the route guard refuses an unlisted page.

/** `'signed-in'` lets anyone who is signed in open the page. */
export const pagePermissions: Record<string, Permission | 'signed-in'> = {
	'/(app)': 'signed-in',
	'/(app)/notes': ['note', 'read'],
	// Everyone sees who they work with; what they may change there is up to their role.
	'/(app)/members': 'signed-in',
	// An invitation is answered by the person it is addressed to, whatever workspace they are in.
	'/(app)/invitations': 'signed-in',
	// The audit log, for those who run the workspace.
	'/(app)/activity': ['audit', 'read'],
	// Your own account, whatever your role.
	'/(app)/account': 'signed-in'
};

/** The sections of src/routes/(app)/ the actor may open, for the sidebar to show. */
export function openableSections(actor: Actor) {
	return Object.keys(pagePermissions).filter((section) => mayOpen(actor, section));
}

/**
 * Whether the actor may open the page with this route id. The longest listed prefix decides:
 * `/(app)/notes/[id]` follows `/(app)/notes`. Pages outside `(app)` are not covered here.
 */
export function mayOpen(actor: Actor, routeId: string) {
	const section = routeId.match(/^\/\(app\)(\/[^/]+)?/)?.[0];
	if (!section) return true;
	const needed = pagePermissions[section];
	if (!needed) return false;
	return needed === 'signed-in' || allows(actor, needed);
}
