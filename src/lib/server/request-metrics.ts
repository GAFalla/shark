import { durationBuckets, instruments } from '#lib/server/metrics.ts';

// One measurement per request, recorded by `handleLogging` in src/hooks.server.ts beside the
// request's log line: how long it took, by route and status. It follows OpenTelemetry's names
// for HTTP servers, so dashboards made for them work.
//
// Every distinct set of attributes is a series of its own, which a monitoring service stores
// and charges for, so each attribute takes a few known values only. A request's user, workspace
// and address are in its log line and trace instead.

const http = instruments('shark.http', (meter) => ({
	duration: meter.createHistogram('http.server.request.duration', {
		unit: 's',
		description: 'How long the server took to answer a request.',
		advice: { explicitBucketBoundaries: durationBuckets }
	})
}));

/** Methods named as they are; any other is `_OTHER`, so a caller cannot invent new series. */
const knownMethods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);

export function recordRequest(request: {
	method: string;
	/** The route's id, such as `/(app)/notes`; null when no route matched. */
	route: string | null;
	/** For a remote function, its name, such as `7w6lji/addNote`. */
	remote?: string;
	status: number;
	seconds: number;
}) {
	http().duration.record(request.seconds, {
		'http.request.method': knownMethods.has(request.method) ? request.method : '_OTHER',
		'http.response.status_code': request.status,
		...(request.route && { 'http.route': request.route }),
		// A name that does not exist is answered with 404. It is left out, since anyone can ask
		// for any name.
		...(request.remote && request.status !== 404 && { 'app.remote_function': request.remote })
	});
}
