import { trace } from '@opentelemetry/api';
import {
	InMemorySpanExporter,
	SimpleSpanProcessor,
	type TracerProvider
} from '@opentelemetry/sdk-trace';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { currentTraceParent, linkTo, startTracing, stopTracing } from './tracing.ts';

const exporter = new InMemorySpanExporter();
let provider: TracerProvider;

beforeAll(() => {
	provider = startTracing('test', new SimpleSpanProcessor({ exporter }));
});
afterAll(() => stopTracing(provider));
beforeEach(() => exporter.reset());

const tracer = () => trace.getTracer('test');

describe('spans', () => {
	test('lose the query string of an address, which can hold a reset token', () => {
		tracer()
			.startSpan('request', {
				attributes: {
					'http.url': 'https://app.example/reset-password?token=secret#top',
					'http.route': '/(public)/reset-password'
				}
			})
			.end();

		const [span] = exporter.getFinishedSpans();
		expect(span?.attributes['http.url']).toBe('https://app.example/reset-password');
		expect(span?.attributes['http.route']).toBe('/(public)/reset-password');
	});

	test('mask email addresses in errors and attributes', () => {
		const span = tracer().startSpan('send', { attributes: { note: 'to ada@example.com' } });
		span.recordException(new Error('550 Mailbox <ada@example.com> unavailable'));
		span.setStatus({ code: 2, message: 'Refused bob@example.com' });
		span.end();

		const [finished] = exporter.getFinishedSpans();
		expect(finished?.attributes.note).toBe('to [email]');
		expect(finished?.events[0]?.attributes?.['exception.message']).toBe(
			'550 Mailbox <[email]> unavailable'
		);
		expect(JSON.stringify(finished?.events)).not.toContain('example.com');
		expect(finished?.status.message).toBe('Refused [email]');
	});
});

describe('a stored trace', () => {
	test('is the active span, written so a later span can link to it', () => {
		expect(currentTraceParent()).toBeUndefined();

		tracer().startActiveSpan('request', (span) => {
			const traceParent = currentTraceParent();
			expect(traceParent).toBe(`00-${span.spanContext().traceId}-${span.spanContext().spanId}-01`);

			const [link] = linkTo(traceParent);
			expect(link?.context.traceId).toBe(span.spanContext().traceId);
			expect(link?.context.spanId).toBe(span.spanContext().spanId);
			span.end();
		});
	});

	test('links to nothing when there was no trace', () => {
		expect(linkTo(null)).toEqual([]);
		expect(linkTo('not a traceparent')).toEqual([]);
	});
});
