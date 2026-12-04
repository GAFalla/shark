import { getRequestEvent, query } from '$app/server';
import { getUser } from '#lib/auth.remote.ts';
import { anonymous } from '#lib/server/access.ts';
import { getWorkspaces } from '#lib/workspaces.remote.ts';

/**
 * What the app shell needs, if the visitor is signed in, otherwise `null`. For the error page,
 * which anyone can reach: a signed-in visitor keeps the sidebar, so they are not stranded.
 * Anything going wrong here gives `null` too, so a broken database still shows an error page.
 */
export const getShell = query(
	anonymous(async () => {
		if (!getRequestEvent().locals.actor) return null;
		try {
			return { user: await getUser(), workspaces: await getWorkspaces() };
		} catch {
			return null;
		}
	})
);
