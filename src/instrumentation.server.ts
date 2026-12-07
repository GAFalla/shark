import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace';
import {
	OTEL_EXPORTER_OTLP_ENDPOINT,
	OTEL_EXPORTER_OTLP_HEADERS,
	OTEL_SERVICE_NAME
} from '$app/env/private';
import { startTracing } from '#lib/server/tracing.ts';

// SvelteKit loads this before the app. When a collector is configured, spans go to it in
// batches; otherwise nothing starts, and SvelteKit's spans cost next to nothing. See
// src/lib/server/tracing.ts.

if (OTEL_EXPORTER_OTLP_ENDPOINT) {
	const exporter = new OTLPTraceExporter({
		url: `${OTEL_EXPORTER_OTLP_ENDPOINT.replace(/\/$/, '')}/v1/traces`,
		headers: parseHeaders(OTEL_EXPORTER_OTLP_HEADERS)
	});
	const provider = startTracing(OTEL_SERVICE_NAME, new BatchSpanProcessor({ exporter }));
	// Sends the spans still waiting when the host stops the server.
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
