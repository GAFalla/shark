import {
	context,
	propagation,
	ROOT_CONTEXT,
	trace,
	type Attributes,
	type Link
} from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
	TracerProvider,
	type ReadableSpan,
	type Span,
	type SpanProcessor
} from '@opentelemetry/sdk-trace';
import { maskEmails } from '#lib/server/log.ts';

// Tracing with OpenTelemetry: SvelteKit makes a span for each request, hook, remote function and
// endpoint (`tracing.server` in vite.config.ts), and the outbox one for each delivery. They are
// sent to whatever collector OTEL_EXPORTER_OTLP_ENDPOINT names; without it, tracing stays off
// and costs nothing. src/instrumentation.server.ts starts it. See "Logging" in AGENTS.md.

/**
 * Starts sending spans through `processor`. Called once, by src/instrumentation.server.ts, and
 * by tests with a processor that keeps the spans in memory. Every span is cleaned on its way out
 * (`PrivateSpanProcessor`).
 */
export function startTracing(serviceName: string, processor: SpanProcessor) {
	const provider = new TracerProvider({
		resource: resourceFromAttributes({ 'service.name': serviceName }),
		spanProcessors: [new PrivateSpanProcessor(processor)]
	});
	context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
	propagation.setGlobalPropagator(new W3CTraceContextPropagator());
	trace.setGlobalTracerProvider(provider);
	return provider;
}

/** Undoes `startTracing`, for tests. */
export async function stopTracing(provider: TracerProvider) {
	await provider.shutdown();
	trace.disable();
	propagation.disable();
	context.disable();
}

/**
 * Keeps what the logs keep out of traces too (see "Logging" in AGENTS.md). SvelteKit records
 * each request's full address, whose query string can hold a reset token, and the message and
 * stack of each error, which can quote an email address. Before a span is sent, addresses lose
 * their query string and anything shaped like an email address is masked.
 */
export class PrivateSpanProcessor implements SpanProcessor {
	constructor(private readonly next: SpanProcessor) {}

	onStart(span: Span, parentContext: Parameters<SpanProcessor['onStart']>[1]) {
		this.next.onStart(span, parentContext);
	}

	onEnding(span: Span) {
		cleanAttributes(span.attributes);
		for (const event of span.events) if (event.attributes) cleanAttributes(event.attributes);
		if (span.status.message) span.status.message = maskEmails(span.status.message);
		this.next.onEnding?.(span);
	}

	onEnd(span: ReadableSpan) {
		this.next.onEnd(span);
	}

	forceFlush() {
		return this.next.forceFlush();
	}

	shutdown() {
		return this.next.shutdown();
	}
}

function cleanAttributes(attributes: Attributes) {
	for (const [key, value] of Object.entries(attributes)) {
		attributes[key] = cleanValue(key, value);
	}
}

function cleanValue(key: string, value: Attributes[string]) {
	if (typeof value !== 'string') return value;
	const text = key.endsWith('.url') || key.endsWith('.location') ? withoutQuery(value) : value;
	return maskEmails(text);
}

/** `https://app.example/reset-password?token=abc` → `https://app.example/reset-password`. */
function withoutQuery(address: string) {
	const cut = address.search(/[?#]/);
	return cut === -1 ? address : address.slice(0, cut);
}

/**
 * The current trace as a W3C `traceparent`, to store with something that is handled later, such
 * as an outbox event. Undefined when tracing is off or nothing is being traced.
 */
export function currentTraceParent(): string | undefined {
	const carrier: { traceparent?: string } = {};
	propagation.inject(context.active(), carrier);
	return carrier.traceparent;
}

/** A link to the trace a stored `traceparent` names, for a span that continues its work later. */
export function linkTo(traceParent: string | null | undefined): Link[] {
	if (!traceParent) return [];
	const spanContext = trace.getSpanContext(
		propagation.extract(ROOT_CONTEXT, { traceparent: traceParent })
	);
	return spanContext ? [{ context: spanContext }] : [];
}
