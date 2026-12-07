import { SpanKind, SpanStatusCode, trace } from '@opentelemetry/api';
import {
	InMemorySpanExporter,
	SimpleSpanProcessor,
	type TracerProvider
} from '@opentelemetry/sdk-trace';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { outboxEvent } from '#lib/server/db/schema.ts';
import { inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { startTracing, stopTracing } from '#lib/server/tracing.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeEventRecorder } from './event-recorder.ts';
import { defaultSettings, makeOutboxWorker } from './worker.ts';

// With tracing on, an event remembers the request that recorded it, and each delivery's span
// links back to that request's trace, however much later it runs.

type Pinged = { type: 'test.pinged'; to: string };

const exporter = new InMemorySpanExporter();
let provider: TracerProvider;

beforeAll(() => {
	provider = startTracing('test', new SimpleSpanProcessor({ exporter }));
});
afterAll(() => stopTracing(provider));
beforeEach(() => exporter.reset());

const silent = { warn: () => {}, error: () => {} };
const settings = { ...defaultSettings, retryDelaySeconds: () => 60 };

test("a delivery's span links to the request that recorded the event", () =>
	inRolledBackTransaction(async (tx) => {
		const worker = makeOutboxWorker({
			db: tx,
			handlers: {
				'test.pinged': {
					'test.works': () => Promise.resolve(),
					'test.fails': () => Promise.reject(new Error('The mail server is down'))
				}
			},
			newId: newUuid,
			settings,
			log: silent
		});
		const events = makeEventRecorder<Pinged>(tx, newUuid);

		const request = await trace.getTracer('test').startActiveSpan('request', async (span) => {
			await events.record({ type: 'test.pinged', to: 'Ada' });
			span.end();
			return span.spanContext();
		});

		const [stored] = await tx.select().from(outboxEvent).where(eq(outboxEvent.type, 'test.pinged'));
		expect(stored?.traceParent).toBe(`00-${request.traceId}-${request.spanId}-01`);

		await worker.runOnce();
		await worker.runOnce();

		const deliveries = exporter
			.getFinishedSpans()
			.filter((span) => span.name.startsWith('outbox '));
		expect(deliveries.map((span) => span.name).sort()).toEqual([
			'outbox test.fails',
			'outbox test.works'
		]);
		for (const span of deliveries) {
			expect(span.kind).toBe(SpanKind.CONSUMER);
			// Its own trace, linked to the request's rather than inside it.
			expect(span.spanContext().traceId).not.toBe(request.traceId);
			expect(span.links.map((link) => link.context.spanId)).toEqual([request.spanId]);
			expect(span.attributes['app.outbox.event_type']).toBe('test.pinged');
		}

		const failed = deliveries.find((span) => span.name === 'outbox test.fails');
		expect(failed?.status.code).toBe(SpanStatusCode.ERROR);
		expect(failed?.events[0]?.attributes?.['exception.message']).toBe('The mail server is down');
	}));

test('an event recorded outside any trace stores none', () =>
	inRolledBackTransaction(async (tx) => {
		await makeEventRecorder<Pinged>(tx, newUuid).record({ type: 'test.pinged', to: 'Ada' });
		const [stored] = await tx.select().from(outboxEvent).where(eq(outboxEvent.type, 'test.pinged'));
		expect(stored?.traceParent).toBeNull();
	}));
