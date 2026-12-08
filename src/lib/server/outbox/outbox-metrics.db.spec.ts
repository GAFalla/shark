import type { MeterProvider } from '@opentelemetry/sdk-metrics';
import { sql } from 'drizzle-orm';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { outboxDelivery, outboxEvent } from '#lib/server/db/schema.ts';
import { inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { startMetrics, stopMetrics } from '#lib/server/metrics.ts';
import { TestMetricReader } from '#lib/server/metrics-testing.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { PermanentFailure } from './errors.ts';
import { makeEventRecorder } from './event-recorder.ts';
import { observeQueue } from './metrics.ts';
import { defaultSettings, makeOutboxWorker } from './worker.ts';

// With metrics on, the outbox counts each delivery by how it went, and reports how much work is
// waiting and for how long.

type Pinged = { type: 'test.pinged'; to: string };

let reader: TestMetricReader;
let provider: MeterProvider;

beforeEach(() => {
	reader = new TestMetricReader();
	provider = startMetrics('test', reader);
});
afterEach(() => stopMetrics(provider));

const silent = { warn: () => {}, error: () => {} };

test('each delivery is counted by handler and outcome, and timed', () =>
	inRolledBackTransaction(async (tx) => {
		const worker = makeOutboxWorker({
			db: tx,
			handlers: {
				'test.pinged': {
					'test.works': () => Promise.resolve(),
					'test.fails': () => Promise.reject(new Error('The mail server is down')),
					'test.refused': () => Promise.reject(new PermanentFailure('No such mailbox'))
				}
			},
			newId: newUuid,
			settings: { ...defaultSettings, retryDelaySeconds: () => 60 },
			log: silent
		});
		await makeEventRecorder<Pinged>(tx, newUuid).record({ type: 'test.pinged', to: 'Ada' });
		await worker.runOnce();

		const counted = await reader.points('app.outbox.deliveries');
		const handler = (point: (typeof counted)[number]) =>
			String(point.attributes['app.outbox.handler']);
		expect(counted.sort((a, b) => handler(a).localeCompare(handler(b)))).toEqual([
			{
				attributes: {
					'app.outbox.handler': 'test.fails',
					'app.outbox.event_type': 'test.pinged',
					'app.outbox.outcome': 'retry'
				},
				value: 1
			},
			{
				attributes: {
					'app.outbox.handler': 'test.refused',
					'app.outbox.event_type': 'test.pinged',
					'app.outbox.outcome': 'dead'
				},
				value: 1
			},
			{
				attributes: {
					'app.outbox.handler': 'test.works',
					'app.outbox.event_type': 'test.pinged',
					'app.outbox.outcome': 'done'
				},
				value: 1
			}
		]);

		const timed = await reader.points('app.outbox.delivery.duration');
		expect(timed).toHaveLength(3);
		for (const { value } of timed) expect(value).toMatchObject({ count: 1 });
	}));

test('the queue reports the deliveries due, and how long the oldest work has waited', () =>
	inRolledBackTransaction(async (tx) => {
		const worker = makeOutboxWorker({ db: tx, handlers: {}, newId: newUuid, log: silent });
		// The database this runs on may hold work of its own, so compare with before.
		const before = await worker.queueState();

		// An event not yet handed to its handlers, recorded 90 seconds ago,
		await tx.insert(outboxEvent).values({
			id: newUuid(),
			kind: 'domain',
			type: 'test.pinged',
			payload: { type: 'test.pinged', to: 'Ada' },
			occurredAt: sql`now() - interval '90 seconds'`
		});
		// and one that was, with a delivery due for 30 seconds, one waiting to retry, and one done.
		const eventId = newUuid();
		await tx.insert(outboxEvent).values({
			id: eventId,
			kind: 'domain',
			type: 'test.pinged',
			payload: { type: 'test.pinged', to: 'Grace' },
			dispatchedAt: sql`now()`
		});
		await tx.insert(outboxDelivery).values([
			{ id: newUuid(), eventId, handler: 'due', availableAt: sql`now() - interval '30 seconds'` },
			{ id: newUuid(), eventId, handler: 'later', availableAt: sql`now() + interval '60 seconds'` },
			{ id: newUuid(), eventId, handler: 'finished', status: 'done' }
		]);

		const after = await worker.queueState();
		expect(after.due).toBe(before.due + 1);
		expect(after.lagSeconds).toBeGreaterThanOrEqual(90);

		// The same numbers reach the metrics each time they are collected.
		const stop = observeQueue(worker.queueState);
		try {
			expect(await reader.points('app.outbox.due')).toEqual([{ attributes: {}, value: after.due }]);
			expect(await reader.points('app.outbox.lag')).toEqual([
				{ attributes: {}, value: after.lagSeconds }
			]);
		} finally {
			stop();
		}
	}));
