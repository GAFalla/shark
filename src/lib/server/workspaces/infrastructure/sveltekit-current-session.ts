import { eq } from 'drizzle-orm';
import { getRequestEvent } from '$app/server';
import type { Database } from '#lib/server/db/index.ts';
import { session } from '#lib/server/db/schema.ts';
import type { CurrentSession } from '../application/ports/current-session.ts';

/**
 * The session of the request SvelteKit is handling, as Better Auth stores it. The active
 * workspace is Better Auth's `activeOrganizationId`, which src/hooks.server.ts reads.
 */
export function makeSvelteKitCurrentSession(db: Database): CurrentSession {
	return {
		setActiveWorkspace: async (workspaceId) => {
			const current = getRequestEvent().locals.session;
			if (!current) throw new Error('There is no session to change');
			await db
				.update(session)
				.set({ activeOrganizationId: workspaceId })
				.where(eq(session.id, current.id));
		}
	};
}
