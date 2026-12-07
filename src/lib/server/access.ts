import { error, redirect } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import { m } from '#lib/paraglide/messages.js';
import type { User } from '#lib/server/auth.ts';
import { withHttpErrors } from '#lib/server/http.ts';
import { mayOpen } from '#lib/server/page-permissions.ts';
import { signInReturningTo } from '#lib/server/return-to.ts';
import type { Actor, StaffActor } from '#lib/server/shared/actor.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { workspaces } from '#lib/server/workspaces/index.ts';

// Every export of a `*.remote.ts` file must wrap its handler in one of these three functions,
// so each remote function states who may call it. `pnpm lint` enforces this (see
// eslint.config.js).
//
// This is the only check that protects a remote function. The route guard in hooks.server.ts
// cannot do it: remote calls report the page they came from in a header the client controls.
//
// Each wrapper also turns the domain errors a use case throws into HTTP errors (see
// src/lib/server/http.ts), so remote functions do not handle them one by one.

/**
 * The actor for a signed-in user, as the use cases see them: who they are, and the workspace
 * they are working in. A user who has no workspace yet is given their own first. Called once per
 * request, in src/hooks.server.ts.
 */
export async function actorFor(user: User, activeWorkspaceId: string | null | undefined) {
	// The session is the one source of user ids, so this is the one place one gets its brand.
	const id = user.id as UserId;

	let membership = await workspaces.currentMembership({ id }, { activeWorkspaceId });
	if (!membership) {
		await workspaces.addFirstWorkspace(
			{ id, name: user.name },
			{ name: m.workspace_personal_name({ name: user.name }) }
		);
		membership = await workspaces.currentMembership({ id }, { activeWorkspaceId });
	}
	if (!membership) throw new Error(`User ${id} has no workspace`);

	return {
		id,
		name: user.name,
		email: user.email,
		// Better Auth stores several roles as a comma-separated list.
		siteRoles: user.role?.split(',').map((role) => role.trim()) ?? [],
		workspace: { ...membership.workspace, role: membership.role }
	} satisfies Actor;
}

/**
 * Returns the actor as a `StaffActor` if they are staff, otherwise `undefined`. The only place a
 * `StaffActor` is made. Staff are the users with Better Auth's site-wide "admin" role.
 */
export function asStaff(actor: Actor | undefined): StaffActor | undefined {
	return actor?.siteRoles.includes('admin') ? (actor as StaffActor) : undefined;
}

/**
 * Whether a signed-in actor may open the route: a staff route if they are staff, a route in
 * (app) if their role has the permission its section lists (src/lib/server/page-permissions.ts).
 */
export function mayOpenRoute(actor: Actor, routeId: string) {
	if (routeId.startsWith('/(staff)')) return !!asStaff(actor);
	return mayOpen(actor, routeId);
}

/**
 * The page guard for a layout's server `load`: a 403 for a page the actor may not open. The route
 * guard in src/hooks.server.ts leaves pages to this, because an error thrown in a hook is shown
 * with SvelteKit's bare fallback page, while one thrown here is shown with the app's error page,
 * inside the app. Signed-out visitors never get here: the hook sends them to sign in.
 */
export function guardPage({ locals, route }: { locals: App.Locals; route: { id: string | null } }) {
	if (locals.actor && route.id && !mayOpenRoute(locals.actor, route.id)) {
		error(403, m.error_no_access_page());
	}
}

/** Marks a remote function as public on purpose: anyone can call it, signed in or not. */
export function anonymous<Args extends unknown[], Out>(
	handler: (...args: Args) => Out
): (...args: Args) => Out {
	return withHttpErrors(handler);
}

/**
 * Marks a remote function as private. Callers without a session get a 401, and the handler
 * receives the signed-in user, as an `Actor`, as its first argument.
 *
 * This only proves who the caller is. What that user may read or change is decided by the use
 * cases the handler calls, which take the user as their actor (see src/lib/server/notes/).
 */
export function authed<Args extends unknown[], Out>(
	handler: (actor: Actor, ...args: Args) => Out
): (...args: Args) => Out {
	return withHttpErrors((...args) => {
		const event = getRequestEvent();
		const { actor } = event.locals;
		if (!actor) {
			// A form sent after the session has ended goes to sign-in, and back to its page after;
			// a refusal would read as "try again", which can never work. Only forms may redirect.
			if (isFormSubmission(event.request)) redirect(303, signInReturningTo(event.url));
			error(401, m.error_sign_in_to_continue());
		}
		return handler(actor, ...args);
	});
}

/**
 * Whether the request is a remote form being submitted. Its content type is SvelteKit's own for
 * enhanced forms; queries are GET and commands send JSON. For a form, SvelteKit sets `event.url`
 * to the page it was sent from. `src/routes/error.e2e.ts` fails if this stops matching.
 */
function isFormSubmission(request: Request) {
	return request.headers.get('content-type') === 'application/x-sveltekit-formdata';
}

/**
 * Marks a remote function as staff-only. Callers without a session get a 401, other users a
 * 403, and the handler receives the staff member as its first argument.
 */
export function staff<Args extends unknown[], Out>(
	handler: (staffActor: StaffActor, ...args: Args) => Out
): (...args: Args) => Out {
	return withHttpErrors((...args) => {
		const { actor } = getRequestEvent().locals;
		if (!actor) error(401, m.error_sign_in_to_continue());
		const staffActor = asStaff(actor);
		if (!staffActor) error(403, m.error_no_access());
		return handler(staffActor, ...args);
	});
}
