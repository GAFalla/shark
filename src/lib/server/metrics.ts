import { metrics, type Meter, type MeterProvider as ApiMeterProvider } from '@opentelemetry/api';
import { MeterProvider, type MetricReader } from '@opentelemetry/sdk-metrics';
import { serviceResource } from '#lib/server/telemetry-resource.ts';

// Metrics with OpenTelemetry: counts and durations, added up on the server and sent every
// minute to whatever collector OTEL_EXPORTER_OTLP_ENDPOINT names (or
// OTEL_EXPORTER_OTLP_METRICS_ENDPOINT). Without one, nothing is measured or sent.
// src/instrumentation.server.ts starts it. See "Metrics" in AGENTS.md.
//
// What is measured: each request (src/lib/server/request-metrics.ts), and the outbox's
// deliveries and how far behind it is (src/lib/server/outbox/metrics.ts).

/**
 * Starts measuring, with `reader` collecting the measurements. Called once, by
 * src/instrumentation.server.ts, and by tests with a reader they collect from themselves.
 */
export function startMetrics(serviceName: string, reader: MetricReader) {
	const provider = new MeterProvider({
		resource: serviceResource(serviceName),
		readers: [reader]
	});
	metrics.setGlobalMeterProvider(provider);
	return provider;
}

/** Undoes `startMetrics`, for tests. */
export async function stopMetrics(provider: MeterProvider) {
	await provider.shutdown();
	metrics.disable();
}

/**
 * A module's instruments, made the first time they are used:
 * `const outbox = instruments('shark.outbox', (meter) => ({ deliveries: meter.createCounter(…) }))`,
 * then `outbox().deliveries.add(1)`.
 *
 * Unlike a tracer, a meter taken before measuring starts stays one that measures nothing, so
 * instruments cannot be made when a module loads. These are made again if the provider changes,
 * as it does between tests.
 */
export function instruments<T>(scope: string, make: (meter: Meter) => T): () => T {
	const made = new WeakMap<ApiMeterProvider, T>();
	return () => {
		const provider = metrics.getMeterProvider();
		let found = made.get(provider);
		if (!found) {
			found = make(provider.getMeter(scope));
			made.set(provider, found);
		}
		return found;
	};
}

/**
 * The buckets a duration in seconds is counted in: from 5 milliseconds to 10 seconds, as
 * OpenTelemetry recommends for HTTP. A dashboard estimates percentiles from them.
 */
export const durationBuckets = [
	0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10
];

/** Seconds since `started`, a `performance.now()`. */
export const secondsSince = (started: number) => (performance.now() - started) / 1000;
