import { getRequestEvent } from '$app/server';
import { auth } from '#lib/server/auth.ts';
import { log } from '#lib/server/log.ts';
import type { Bans } from '../application/ports/bans.ts';

/**
 * Bans through Better Auth's admin plugin, acting for the staff member whose request this is.
 * Better Auth checks again that they may ban, and ends the banned user's sessions. Staff-only,
 * so `auth.api` rather than `callAuth` (see "Access rules" in AGENTS.md).
 */
export function makeBetterAuthBans(): Bans {
	const headers = () => getRequestEvent().request.headers;
	return {
		ban: async (id, reason) => {
			await auth.api.banUser({ body: { userId: id, banReason: reason }, headers: headers() });
			log.info('User banned', { userId: id });
		},
		unban: async (id) => {
			await auth.api.unbanUser({ body: { userId: id }, headers: headers() });
			log.info('User unbanned', { userId: id });
		}
	};
}
