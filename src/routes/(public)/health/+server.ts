import { json } from '@sveltejs/kit';
import { databaseIsReachable } from '#lib/server/health.ts';
import type { RequestHandler } from './$types';

// For the host: it calls this to decide whether a new version is ready for traffic and whether
// a running one needs restarting. Public, because hosts do not sign in. It says nothing about
// the app beyond up or down.
export const GET: RequestHandler = async () => {
	const ok = await databaseIsReachable();
	return json(
		{ status: ok ? 'ok' : 'unavailable' },
		{ status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } }
	);
};
