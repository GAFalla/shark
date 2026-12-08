import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace';
import {
	OTEL_EXPORTER_OTLP_ENDPOINT,
	OTEL_EXPORTER_OTLP_HEADERS,
	OTEL_EXPORTER_OTLP_METRICS_ENDPOINT,
	OTEL_EXPORTER_OTLP_TRACES_ENDPOINT,
	OTEL_METRIC_EXPORT_INTERVAL,
	OTEL_SERVICE_NAME
} from '$app/env/private';
import { startMetrics } from '#lib/server/metrics.ts';
import { startTracing } from '#lib/server/tracing.ts';

// SvelteKit loads this before the app. Traces and metrics each start when they have somewhere
// to go: a collector at OTEL_EXPORTER_OTLP_ENDPOINT takes both, and the settings for one of them
// send it somewhere else. Otherwise nothing starts, and they cost next to nothing. See
// src/lib/server/tracing.ts and src/lib/server/metrics.ts.

const headers = parseHeaders(OTEL_EXPORTER_OTLP_HEADERS);

/** Where to send a signal: its own setting, else its path under the collector's address. */
const destination = (own: string | undefined, path: string) =>
	own ??
	(OTEL_EXPORTER_OTLP_ENDPOINT && `${OTEL_EXPORTER_OTLP_ENDPOINT.replace(/\/$/, '')}${path}`);

const tracesUrl = destination(OTEL_EXPORTER_OTLP_TRACES_ENDPOINT, '/v1/traces');
if (tracesUrl) {
	const exporter = new OTLPTraceExporter({ url: tracesUrl, headers });
	// Spans go in batches.
	const provider = startTracing(OTEL_SERVICE_NAME, new BatchSpanProcessor({ exporter }));
	// Sends the spans still waiting when the host stops the server.
	process.on('sveltekit:shutdown', () => void provider.shutdown());
}

const metricsUrl = destination(OTEL_EXPORTER_OTLP_METRICS_ENDPOINT, '/v1/metrics');
if (metricsUrl) {
	const reader = new PeriodicExportingMetricReader({
		exporter: new OTLPMetricExporter({ url: metricsUrl, headers }),
		exportIntervalMillis: OTEL_METRIC_EXPORT_INTERVAL,
		// A send may take no longer than the time until the next.
		exportTimeoutMillis: Math.min(30_000, OTEL_METRIC_EXPORT_INTERVAL)
	});
	const provider = startMetrics(OTEL_SERVICE_NAME, reader);
	// Sends what was measured since the last send when the host stops the server.
	process.on('sveltekit:shutdown', () => void provider.shutdown());
}

/** `name=value,name2=value2`, as OpenTelemetry's own settings write headers. */
function parseHeaders(value: string | undefined) {
	return Object.fromEntries(
		(value ?? '')
			.split(',')
			.map((pair) => pair.split('=').map((part) => decodeURIComponent(part.trim())))
			.filter((pair): pair is [string, string] => pair.length === 2 && pair[0] !== '')
	);
}
