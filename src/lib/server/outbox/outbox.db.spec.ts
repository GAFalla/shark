import { eq, inArray } from 'drizzle-orm';
import { describe, expect, test, vi } from 'vitest';
import type { Database } from '#lib/server/db/index.ts';
import { outboxDelivery, outboxEvent } from '#lib/server/db/schema.ts';
import { inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { DELIVERY_GAVE_UP, type DeliveryGaveUp } from './application-events.ts';
import { PermanentFailure } from './errors.ts';
import { makeEventRecorder } from './event-recorder.ts';
import type { EventHandlers } from './handlers.ts';
import { defaultSettings, makeOutboxWorker } from './worker.ts';

// The outbox against Postgres, in a transaction that is rolled back. The worker only sees rows
// committed by others or written in this transaction, so each test looks at its own events.

type Pinged = { type: 'test.pinged'; to: string };
type TestEvent = Pinged | DeliveryGaveUp<Pinged>;

const silent = { warn: () => {}, error: () => {} };
const settings = { ...defaultSettings, maxAttempts: 3, retryDelaySeconds: () => 60 };

function setup(tx: Database, handlers: EventHandlers<TestEvent>) {
	const worker = makeOutboxWorker({ db: tx, handlers, newId: newUuid, settings, log: silent });
	const events = makeEventRecorder<Pinged>(tx, newUuid);

	const deliveriesOf = async (type: string) =>
		tx
			.select({
				handler: outboxDelivery.handler,
				status: outboxDelivery.status,
				attempts: outboxDelivery.attempts,
				lastError: outboxDelivery.lastError,
				payload: outboxEvent.payload
			})
			.from(outboxDelivery)
			.innerJoin(outboxEvent, eq(outboxEvent.id, outboxDelivery.eventId))
			.where(eq(outboxEvent.type, type));

	/** Makes this test's waiting deliveries due now, as if their retry delay had passed. */
	const timePasses = () =>
		tx
			.update(outboxDelivery)
			.set({ availableAt: new Date(0) })
			.where(inArray(outboxDelivery.eventId, tx.select({ id: outboxEvent.id }).from(outboxEvent)));

	return { worker, events, deliveriesOf, timePasses };
}

describe('the outbox', () => {
	test('hands each event to every handler of its type, once', () =>
		inRolledBackTransaction(async (tx) => {
			const first = vi.fn(() => Promise.resolve());
			const second = vi.fn(() => Promise.resolve());
			const { worker, events, deliveriesOf } = setup(tx, {
				'test.pinged': { first, second }
			});

			await events.record({ type: 'test.pinged', to: 'Ada' });
			await worker.runOnce();
			await worker.runOnce();

			expect(first).toHaveBeenCalledTimes(1);
			expect(first).toHaveBeenCalledWith(
				{ type: 'test.pinged', to: 'Ada' },
				expect.objectContaining({ eventId: expect.any(String) as string })
			);
			expect(second).toHaveBeenCalledTimes(1);
			expect(await deliveriesOf('test.pinged')).toMatchObject([
				{ status: 'done', attempts: 1 },
				{ status: 'done', attempts: 1 }
			]);
		}));

	test('retries a failed handler on its own, later', () =>
		inRolledBackTransaction(async (tx) => {
			const works = vi.fn(() => Promise.resolve());
			const flaky = vi
				.fn<() => Promise<void>>()
				.mockRejectedValueOnce(new Error('Mail server down'))
				.mockResolvedValue();
			const { worker, events, deliveriesOf, timePasses } = setup(tx, {
				'test.pinged': { works, flaky }
			});

			await events.record({ type: 'test.pinged', to: 'Ada' });
			await worker.runOnce();
			expect(await deliveriesOf('test.pinged')).toEqual(
				expect.arrayContaining([
					expect.objectContaining({ handler: 'works', status: 'done' }),
					expect.objectContaining({
						handler: 'flaky',
						status: 'pending',
						lastError: 'Error: Mail server down'
					})
				])
			);

			// Not due yet: nothing runs.
			await worker.runOnce();
			expect(flaky).toHaveBeenCalledTimes(1);

			await timePasses();
			await worker.runOnce();
			expect(flaky).toHaveBeenCalledTimes(2);
			expect(works).toHaveBeenCalledTimes(1);
			expect(await deliveriesOf('test.pinged')).toEqual(
				expect.arrayContaining([expect.objectContaining({ handler: 'flaky', status: 'done' })])
			);
		}));

	test('gives up after the last attempt, and records that it did', () =>
		inRolledBackTransaction(async (tx) => {
			const broken = vi.fn(() => Promise.reject(new Error('No such mailbox')));
			const onGiveUp = vi.fn(() => Promise.resolve());
			const { worker, events, deliveriesOf, timePasses } = setup(tx, {
				'test.pinged': { broken },
				[DELIVERY_GAVE_UP]: { onGiveUp }
			});

			await events.record({ type: 'test.pinged', to: 'Ada' });
			for (let attempt = 1; attempt <= settings.maxAttempts; attempt++) {
				await worker.runOnce();
				await timePasses();
			}
			await worker.runOnce();

			expect(broken).toHaveBeenCalledTimes(settings.maxAttempts);
			expect(await deliveriesOf('test.pinged')).toMatchObject([
				{ status: 'dead', attempts: 3, lastError: 'Error: No such mailbox' }
			]);
			expect(onGiveUp).toHaveBeenCalledWith(
				{
					type: DELIVERY_GAVE_UP,
					eventId: expect.any(String) as string,
					handler: 'broken',
					attempts: 3,
					error: 'Error: No such mailbox',
					event: { type: 'test.pinged', to: 'Ada' }
				},
				expect.anything()
			);
		}));

	test('gives up at once on a permanent failure', () =>
		inRolledBackTransaction(async (tx) => {
			const refused = vi.fn(() => Promise.reject(new PermanentFailure('Address refused')));
			const { worker, events, deliveriesOf } = setup(tx, { 'test.pinged': { refused } });

			await events.record({ type: 'test.pinged', to: 'Ada' });
			await worker.runOnce();

			expect(refused).toHaveBeenCalledTimes(1);
			expect(await deliveriesOf('test.pinged')).toMatchObject([
				{ status: 'dead', attempts: 1, lastError: 'PermanentFailure: Address refused' }
			]);
		}));

	test('gives up on a delivery whose handler has been renamed or removed', () =>
		inRolledBackTransaction(async (tx) => {
			const { worker, deliveriesOf } = setup(tx, { 'test.pinged': {} });
			// A delivery made while a handler called "gone" was still listed.
			const eventId = newUuid();
			await tx.insert(outboxEvent).values({
				id: eventId,
				kind: 'domain',
				type: 'test.pinged',
				payload: { type: 'test.pinged', to: 'Ada' },
				dispatchedAt: new Date()
			});
			await tx.insert(outboxDelivery).values({ id: newUuid(), eventId, handler: 'gone' });

			await worker.runOnce();

			expect(await deliveriesOf('test.pinged')).toMatchObject([
				{ status: 'dead', lastError: 'PermanentFailure: No handler "gone" for test.pinged' }
			]);
		}));

	test('a failure to handle a failure is not reported again', () =>
		inRolledBackTransaction(async (tx) => {
			const broken = vi.fn(() => Promise.reject(new PermanentFailure('Address refused')));
			const alsoBroken = vi.fn(() => Promise.reject(new PermanentFailure('Pager down')));
			const { worker, events, deliveriesOf } = setup(tx, {
				'test.pinged': { broken },
				[DELIVERY_GAVE_UP]: { alsoBroken }
			});

			await events.record({ type: 'test.pinged', to: 'Ada' });
			for (let round = 0; round < 4; round++) await worker.runOnce();

			expect(alsoBroken).toHaveBeenCalledTimes(1);
			expect(await deliveriesOf(DELIVERY_GAVE_UP)).toMatchObject([{ status: 'dead' }]);
			const gaveUpEvents = await tx
				.select({ id: outboxEvent.id })
				.from(outboxEvent)
				.where(eq(outboxEvent.type, DELIVERY_GAVE_UP));
			expect(gaveUpEvents).toHaveLength(1);
		}));

	test('an event recorded in a transaction that rolls back is never delivered', () =>
		inRolledBackTransaction(async (tx) => {
			const handler = vi.fn(() => Promise.resolve());
			const { worker } = setup(tx, { 'test.pinged': { handler } });

			await tx
				.transaction(async (inner) => {
					await makeEventRecorder<Pinged>(inner, newUuid).record({
						type: 'test.pinged',
						to: 'Ada'
					});
					throw new Error('The change failed');
				})
				.catch(() => {});
			await worker.runOnce();

			expect(handler).not.toHaveBeenCalled();
		}));
});
