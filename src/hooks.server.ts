import { AsyncLocalStorage } from 'node:async_hooks';
import { error, isHttpError, isRedirect, redirect } from '@sveltejs/kit';
import { building } from '$app/env';
import { actorFor, mayOpenRoute } from '#lib/server/access.ts';
import { auth } from '#lib/server/auth.ts';
import { applyMigrations } from '#lib/server/db/migrate.ts';
import { eventHandlers } from '#lib/server/event-handlers.ts';
import { log, rootLogger } from '#lib/server/log.ts';
import { secondsSince } from '#lib/server/metrics.ts';
import { startCleanUp } from '#lib/server/clean-up.ts';
import { startOutbox } from '#lib/server/outbox/index.ts';
import { recordRequest } from '#lib/server/request-metrics.ts';
import { safeReturnTo, signInReturningTo } from '#lib/server/return-to.ts';
import { securityHeaders } from '#lib/server/security-headers.ts';
import { reportUnexpectedError } from '#lib/server/unexpected-error.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { parseTheme, THEME_COOKIE, themeClass } from '#lib/theme.ts';
import { preferredLanguages, readServerLocaleFrom, regionalLocale } from '#lib/format.ts';
import { m } from '#lib/paraglide/messages.js';
import {
	type Handle,
	type HandleServerError,
	type ServerInit,
	sequence
} from '@sveltejs/kit/hooks';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';

// Runs once when the server starts, before it answers any request. Not during `pnpm build`,
// which starts the server to prerender and must work without a database. Once the schema is up
// to date, the outbox starts delivering events (src/lib/server/event-handlers.ts).
export const init: ServerInit = async () => {
	if (building) return;
	await applyMigrations();
	log.info('Database schema is up to date');
	await startOutbox(eventHandlers);
	startCleanUp();
	log.info('Server started');
};

// An error nobody expected is logged with a reference, and the visitor sees only the reference.
// Errors raised on purpose (`error(404, …)`) and SvelteKit's own pass through unchanged.
export const handleError: HandleServerError = ({ kind, error }) =>
	kind === 'unknown' ? reportUnexpectedError(error) : undefined;

// The Node server announces this when the host asks it to stop (SIGTERM).
process.on('sveltekit:shutdown', () => log.info('Server shutting down'));

// One line per request, once it is answered: what was asked, by whom, and how it went. Every
// other line the request writes carries the same `requestId`, which the response also sends
// back in `x-request-id`. The route id is logged rather than the address, whose query string
// can hold a reset token. The health check, which hosts call every few seconds, logs at debug.
// The same request is measured for the metrics, by route and status but not by who asked
// (src/lib/server/request-metrics.ts).
const handleLogging: Handle = async ({ event, resolve }) => {
	const requestId = newUuid();
	event.locals.log = rootLogger.child({ requestId });
	event.tracing.root.setAttribute('app.request.id', requestId);
	const started = performance.now();

	const finish = (status: number) => {
		const { actor } = event.locals;
		const seconds = secondsSince(started);
		const request = {
			method: event.request.method,
			route: event.route.id,
			// For a remote function, the route is the page that called it; this names the function.
			remote: event.isRemoteRequest ? remoteFunctionName(event.request.url) : undefined,
			status
		};
		const level =
			status >= 500 ? 'error' : event.route.id === '/(public)/health' ? 'debug' : 'info';
		log[level]('Request', {
			...request,
			ms: Math.round(seconds * 1000),
			userId: actor?.id,
			workspaceId: actor?.workspace.id
		});
		recordRequest({ ...request, seconds });
	};

	try {
		const response = await resolve(event);
		finish(response.status);
		response.headers.set('x-request-id', requestId);
		return response;
	} catch (caught) {
		// A redirect or refusal thrown by a hook passes through here on its way to SvelteKit.
		finish(isRedirect(caught) || isHttpError(caught) ? caught.status : 500);
		throw caught;
	}
};

/** `/_app/remote/<file>/<name>` → `<file>/<name>`, without the arguments a query carries. */
function remoteFunctionName(url: string) {
	return new URL(url).pathname.split('/_app/remote/')[1];
}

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

// The tag the current request formats dates and numbers with, such as en-GB (src/lib/format.ts).
const requestLocale = new AsyncLocalStorage<string>();
readServerLocaleFrom(() => requestLocale.getStore());

// The language the words are in, and the region dates and numbers are written for: the
// visitor's own, when their browser asks for one in that language. The page's `lang` says both,
// and the browser formats with it too, so the two write dates the same way.
const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		const tag = regionalLocale(locale, preferredLanguages(request.headers.get('accept-language')));
		return requestLocale.run(tag, () =>
			resolve(
				{ ...event, request },
				{
					transformPageChunk: ({ html }) =>
						html
							.replace('%paraglide.lang%', tag)
							.replace('%paraglide.dir%', getTextDirection(locale))
				}
			)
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
		// Ids only, as in the logs: a trace can be searched by who made the request.
		event.tracing.root.setAttributes({
			'user.id': event.locals.actor.id,
			'app.workspace.id': event.locals.actor.workspace.id
		});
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
/** A route file's route id: '/src/routes/(app)/notes/+page.svelte' → '/(app)/notes'. */
const routeOf = (file: string) => file.slice('/src/routes'.length, file.lastIndexOf('/')) || '/';

// Folders whose layout resets the layouts above it (`+layout@.svelte`), so the guarding layout
// above does not run for the pages inside. The hook keeps refusing those itself.
const resetFolders = Object.keys(import.meta.glob('/src/routes/**/+layout@*.svelte')).map(routeOf);

// The routes whose page runs a guarding layout, worked out when the server is built. A page that
// resets its layouts (`+page@.svelte`) is not one of them, and neither is one inside a folder
// above.
const pageRoutes = new Set(
	Object.keys(import.meta.glob('/src/routes/**/+page.svelte'))
		.map(routeOf)
		.filter((route) => !resetFolders.some((folder) => `${route}/`.startsWith(`${folder}/`)))
);

/**
 * Whether SvelteKit will answer the request with a page rather than an endpoint or data: a
 * browser asking for HTML, on a route that has a page. Such a page is refused by its layout
 * instead (`guardPage` in src/lib/server/access.ts), so the refusal shows the app's error page.
 */
function servesPage(event: Parameters<Handle>[0]['event'], routeId: string) {
	const { method, headers } = event.request;
	return (
		pageRoutes.has(routeId) &&
		!event.isDataRequest &&
		(method === 'GET' || method === 'HEAD') &&
		(headers.get('accept') ?? '').includes('text/html')
	);
}

/**
 * Whether the request comes from a person's browser and so can follow a redirect to a page:
 * loading a page or sending a form without JavaScript (both ask for HTML), or SvelteKit's
 * client fetching a page's data, which it turns into a navigation. A program calling an
 * endpoint, with `fetch` or curl, asks for something else, usually any type or JSON.
 */
function fromBrowser(event: Parameters<Handle>[0]['event']) {
	return event.isDataRequest || (event.request.headers.get('accept') ?? '').includes('text/html');
}

const handleRouteGuard: Handle = ({ event, resolve }) => {
	const routeId = event.route.id;

	// Unknown URLs fall through to the normal 404.
	if (event.isRemoteRequest || routeId === null || routeId.startsWith('/(open)')) {
		return resolve(event);
	}

	const isPublic = routeId.startsWith('/(public)');
	const isSignedIn = !!event.locals.user;

	// Redirects are for people in a browser. A program calling an endpoint gets a status it can
	// act on: told to sign in, it would follow the redirect and read the sign-in page as success.
	if (!isPublic && !isSignedIn) {
		if (!fromBrowser(event)) error(401, m.error_sign_in_to_continue());
		// After signing in, the visitor comes back to the page they asked for.
		redirect(303, signInReturningTo(event.url));
	}
	// The public pages are only useful to visitors who are signed out. Public endpoints, such as
	// the health check, answer whoever calls.
	if (isPublic && isSignedIn && fromBrowser(event)) {
		redirect(303, safeReturnTo(event.url.searchParams.get('redirectTo')) ?? '/');
	}

	// Staff routes need staff, and routes in (app) the permission their section lists in
	// src/lib/server/page-permissions.ts. Pages are refused by their layout instead, so the
	// visitor sees the app's error page; everything else, such as endpoints and the data of a
	// page, is refused here.
	const { actor } = event.locals;
	if (actor && !mayOpenRoute(actor, routeId) && !servesPage(event, routeId)) {
		error(403, m.error_no_access_page());
	}

	return resolve(event);
};

export const handle: Handle = sequence(
	handleLogging,
	handleSecurityHeaders,
	handleTheme,
	handleParaglide,
	handleSession,
	handleRouteGuard
);
