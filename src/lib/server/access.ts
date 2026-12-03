import { error } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import type { User } from '#lib/server/auth.ts';
import { m } from '#lib/paraglide/messages.js';

// Every export of a `*.remote.ts` file must wrap its handler in one of these three functions,
// so each remote function states who may call it. `pnpm lint` enforces this (see
// eslint.config.js).
//
// This is the only check that protects a remote function. The route guard in hooks.server.ts
// cannot do it: remote calls report the page they came from in a header the client controls.

declare const adminBrand: unique symbol;

/**
 * A user who has been checked to be an admin. Only `asAdmin` produces one.
 *
 * Functions that do admin-only work take an `AdminUser` argument. A caller that only holds a
 * plain `User` then fails type-check, which is what stops an `authed` handler from reaching
 * admin-only data.
 */
export type AdminUser = User & { readonly [adminBrand]: true };

/** Returns the user as an `AdminUser` if they have the admin role, otherwise `undefined`. */
export function asAdmin(user: User | undefined): AdminUser | undefined {
	// Better Auth stores several roles as a comma-separated list.
	const roles = user?.role?.split(',').map((role) => role.trim()) ?? [];
	return roles.includes('admin') ? (user as AdminUser) : undefined;
}

/** Marks a remote function as public on purpose: anyone can call it, signed in or not. */
export function anonymous<Args extends unknown[], Out>(
	handler: (...args: Args) => Out
): (...args: Args) => Out {
	return handler;
}

/**
 * Marks a remote function as private. Callers without a session get a 401, and the handler
 * receives the signed-in user as its first argument.
 *
 * This only proves who the caller is. What that user may read or change is decided by the data
 * functions the handler calls, which take the user as an argument (see src/lib/server/notes.ts).
 */
export function authed<Args extends unknown[], Out>(
	handler: (user: User, ...args: Args) => Out
): (...args: Args) => Out {
	return (...args) => {
		const { user } = getRequestEvent().locals;
		if (!user) error(401, m.error_sign_in_to_continue());
		return handler(user, ...args);
	};
}

/**
 * Marks a remote function as admin-only. Callers without a session get a 401, other users a
 * 403, and the handler receives the admin as its first argument.
 */
export function admin<Args extends unknown[], Out>(
	handler: (admin: AdminUser, ...args: Args) => Out
): (...args: Args) => Out {
	return (...args) => {
		const { user } = getRequestEvent().locals;
		if (!user) error(401, m.error_sign_in_to_continue());
		const adminUser = asAdmin(user);
		if (!adminUser) error(403, m.error_no_access());
		return handler(adminUser, ...args);
	};
}
