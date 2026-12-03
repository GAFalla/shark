import { error } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import { m } from '#lib/paraglide/messages.js';
import type { User } from '#lib/server/auth.ts';
import { withHttpErrors } from '#lib/server/http.ts';
import type { AdminActor } from '#lib/server/shared/actor.ts';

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
 * Returns the user as an `AdminActor` if they have the admin role, otherwise `undefined`. The
 * only place an `AdminActor` is made.
 */
export function asAdmin(user: User | undefined): AdminActor | undefined {
	// Better Auth stores several roles as a comma-separated list.
	const roles = user?.role?.split(',').map((role) => role.trim()) ?? [];
	// The brand exists only in types, so the user has to pass through `unknown` to gain it.
	return roles.includes('admin') ? (user as unknown as AdminActor) : undefined;
}

/** Marks a remote function as public on purpose: anyone can call it, signed in or not. */
export function anonymous<Args extends unknown[], Out>(
	handler: (...args: Args) => Out
): (...args: Args) => Out {
	return withHttpErrors(handler);
}

/**
 * Marks a remote function as private. Callers without a session get a 401, and the handler
 * receives the signed-in user as its first argument.
 *
 * This only proves who the caller is. What that user may read or change is decided by the use
 * cases the handler calls, which take the user as their actor (see src/lib/server/notes/).
 */
export function authed<Args extends unknown[], Out>(
	handler: (user: User, ...args: Args) => Out
): (...args: Args) => Out {
	return withHttpErrors((...args) => {
		const { user } = getRequestEvent().locals;
		if (!user) error(401, m.error_sign_in_to_continue());
		return handler(user, ...args);
	});
}

/**
 * Marks a remote function as admin-only. Callers without a session get a 401, other users a
 * 403, and the handler receives the admin as its first argument.
 */
export function admin<Args extends unknown[], Out>(
	handler: (admin: AdminActor, ...args: Args) => Out
): (...args: Args) => Out {
	return withHttpErrors((...args) => {
		const { user } = getRequestEvent().locals;
		if (!user) error(401, m.error_sign_in_to_continue());
		const adminActor = asAdmin(user);
		if (!adminActor) error(403, m.error_no_access());
		return handler(adminActor, ...args);
	});
}
