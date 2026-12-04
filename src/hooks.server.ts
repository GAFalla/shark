import { error, redirect } from '@sveltejs/kit';
import { building } from '$app/env';
import { actorFor, asStaff } from '#lib/server/access.ts';
import { mayOpen } from '#lib/server/page-permissions.ts';
import { auth } from '#lib/server/auth.ts';
import { applyMigrations } from '#lib/server/db/migrate.ts';
import { eventHandlers } from '#lib/server/event-handlers.ts';
import { startOutbox } from '#lib/server/outbox/index.ts';
import { safeReturnTo, signInReturningTo } from '#lib/server/return-to.ts';
import { securityHeaders } from '#lib/server/security-headers.ts';
import { parseTheme, THEME_COOKIE, themeClass } from '#lib/theme.ts';
import { m } from '#lib/paraglide/messages.js';
import { type Handle, type ServerInit, sequence } from '@sveltejs/kit/hooks';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';

// Runs once when the server starts, before it answers any request. Not during `pnpm build`,
// which starts the server to prerender and must work without a database. Once the schema is up
// to date, the outbox starts delivering events (src/lib/server/event-handlers.ts).
export const init: ServerInit = async () => {
	if (building) return;
	await applyMigrations();
	await startOutbox(eventHandlers);
};

// Adds the headers from src/lib/server/security-headers.ts to every response, unless a route
// has set its own value for one of them.
const handleSecurityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	for (const [name, value] of Object.entries(securityHeaders(event.url))) {
		if (!response.headers.has(name)) response.headers.set(name, value);
	}
	return response;
};

// Renders the page in the theme the visitor chose, so it does not flash on load. See
// src/lib/theme.ts.
const handleTheme: Handle = ({ event, resolve }) => {
	const theme = parseTheme(event.cookies.get(THEME_COOKIE));
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%theme%', themeClass(theme))
	});
};

const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		return resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
			}
		);
	});

// The one session lookup per request. Everything else reads `event.locals.actor`: the user and
// the workspace they are working in.
//
// Better Auth's own HTTP endpoints (`/api/auth/*`) are deliberately not mounted: the app talks
// to Better Auth on the server only, through src/lib/auth.remote.ts.
const handleSession: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
		event.locals.actor = await actorFor(session.user, session.session.activeOrganizationId);
	}

	return resolve(event);
};

// Every route is private unless it sits in the `(public)` route group, routes in the `(staff)`
// group are for staff only, and routes in `(app)` need the permission their section lists in
// src/lib/server/page-permissions.ts. Routes in `(open)` are for everyone, signed in or not:
// the links in emails that must work either way.
//
// This covers pages, load functions and `+server.ts` endpoints. It does not cover remote
// functions, and must not try to: a remote call reports the page it came from in a header the
// client controls. Remote functions are guarded one by one with `authed` or `staff` instead
// (src/lib/server/access.ts).
const handleRouteGuard: Handle = ({ event, resolve }) => {
	const routeId = event.route.id;

	// Unknown URLs fall through to the normal 404.
	if (event.isRemoteRequest || routeId === null || routeId.startsWith('/(open)')) {
		return resolve(event);
	}

	const isPublic = routeId.startsWith('/(public)');
	const isSignedIn = !!event.locals.user;

	// After signing in, the visitor comes back to the page they asked for.
	if (!isPublic && !isSignedIn) redirect(303, signInReturningTo(event.url));
	// The public pages are only useful to visitors who are signed out.
	if (isPublic && isSignedIn) {
		redirect(303, safeReturnTo(event.url.searchParams.get('redirectTo')) ?? '/');
	}

	const { actor } = event.locals;
	if (routeId.startsWith('/(staff)') && !asStaff(actor)) error(403, m.error_no_access_page());
	// Pages in (app) need the permission listed in src/lib/server/page-permissions.ts.
	if (actor && !mayOpen(actor, routeId)) error(403, m.error_no_access_page());

	return resolve(event);
};

export const handle: Handle = sequence(
	handleSecurityHeaders,
	handleTheme,
	handleParaglide,
	handleSession,
	handleRouteGuard
);
