import { SpanKind, SpanStatusCode, trace, type Span } from '@opentelemetry/api';
import { and, asc, eq, inArray, isNull, lte, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Database } from '#lib/server/db/index.ts';
import { outboxDelivery, outboxEvent } from '#lib/server/db/schema.ts';
import { log as appLog, type Log as AppLog } from '#lib/server/log.ts';
import { secondsSince } from '#lib/server/metrics.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { linkTo } from '#lib/server/tracing.ts';
import { DELIVERY_GAVE_UP, type DeliveryGaveUp } from './application-events.ts';
import { PermanentFailure } from './errors.ts';
import { recordEvent } from './event-recorder.ts';
import type { AnyEventHandlers, EventHandler } from './handlers.ts';
import { recordDelivery, type DeliveryOutcome, type QueueState } from './metrics.ts';

// The outbox worker. It turns each recorded event into one delivery per handler, then runs the
// deliveries that are due, retrying failures with growing delays until it gives up.
//
// Several servers can run it against one database: rows are claimed with `FOR UPDATE SKIP
// LOCKED`, so each is taken by one worker at a time. A claimed delivery is leased, not locked:
// its `available_at` moves past the lease, so a worker that dies mid-delivery leaves it to be
// tried again once the lease runs out. A handler can therefore run more than once.

export type OutboxSettings = {
	/** How many events, and how many deliveries, to take per round. */
	batchSize: number;
	/** How many tries a delivery gets before the outbox gives up on it. */
	maxAttempts: number;
	/** How long a claimed delivery is left to its worker before another may take it. */
	leaseSeconds: number;
	/** How long to wait after the given failed attempt (1 for the first) before the next. */
	retryDelaySeconds: (attempt: number) => number;
	/** How long to wait between rounds when nothing wakes the worker. */
	pollMilliseconds: number;
	/** How long delivered events are kept, and dead deliveries. */
	keepDoneDays: number;
	keepDeadDays: number;
};

/**
 * 30 seconds, doubling each time to at most six hours, give or take a fifth so that deliveries
 * that failed together do not all retry together. Eight attempts span about two hours.
 */
export function retryDelaySeconds(attempt: number) {
	const delay = Math.min(30 * 2 ** (attempt - 1), 6 * 60 * 60);
	return Math.round(delay * (0.8 + Math.random() * 0.4));
}

export const defaultSettings: OutboxSettings = {
	batchSize: 10,
	maxAttempts: 8,
	leaseSeconds: 60,
	retryDelaySeconds,
	pollMilliseconds: 10_000,
	keepDoneDays: 7,
	keepDeadDays: 30
};

type Log = Pick<AppLog, 'warn' | 'error'>;

const tracer = trace.getTracer('shark.outbox');

type ClaimedDelivery = {
	id: string;
	handler: string;
	attempts: number;
	eventId: string;
	kind: 'domain' | 'application';
	type: string;
	payload: unknown;
	occurredAt: Date;
	traceParent: string | null;
};

/** Seconds from the earliest of a column's times to now; null when there are no rows. */
const secondsSinceEarliest = (column: AnyPgColumn) =>
	sql<number | null>`extract(epoch from now() - min(${column}))::float8`;

export function makeOutboxWorker({
	db,
	handlers,
	newId,
	settings = defaultSettings,
	log = appLog
}: {
	db: Database;
	/** The app's list of who reacts to what: src/lib/server/event-handlers.ts. */
	handlers: AnyEventHandlers;
	newId: IdGenerator;
	settings?: OutboxSettings;
	log?: Log;
}) {
	/** Creates the deliveries for events that have none yet: one per handler of the event's type. */
	const dispatch = () =>
		db.transaction(async (tx) => {
			const events = await tx
				.select({ id: outboxEvent.id, type: outboxEvent.type })
				.from(outboxEvent)
				.where(isNull(outboxEvent.dispatchedAt))
				.orderBy(asc(outboxEvent.occurredAt))
				.limit(settings.batchSize)
				.for('update', { skipLocked: true });
			if (!events.length) return 0;

			const deliveries = events.flatMap((event) =>
				Object.keys(handlers[event.type] ?? {}).map((handler) => ({
					id: newId(),
					eventId: event.id,
					handler
				}))
			);
			if (deliveries.length) {
				await tx.insert(outboxDelivery).values(deliveries).onConflictDoNothing();
			}
			await tx
				.update(outboxEvent)
				.set({ dispatchedAt: sql`now()` })
				.where(
					inArray(
						outboxEvent.id,
						events.map((event) => event.id)
					)
				);
			return events.length;
		});

	/** Takes the deliveries that are due, leasing each to this worker and counting the attempt. */
	async function claim(): Promise<ClaimedDelivery[]> {
		const due = db
			.select({ id: outboxDelivery.id })
			.from(outboxDelivery)
			.where(and(eq(outboxDelivery.status, 'pending'), lte(outboxDelivery.availableAt, sql`now()`)))
			.orderBy(asc(outboxDelivery.availableAt))
			.limit(settings.batchSize)
			.for('update', { skipLocked: true });

		return db
			.update(outboxDelivery)
			.set({
				availableAt: sql`now() + ${settings.leaseSeconds}::int * interval '1 second'`,
				attempts: sql`${outboxDelivery.attempts} + 1`
			})
			.from(outboxEvent)
			.where(and(inArray(outboxDelivery.id, due), eq(outboxEvent.id, outboxDelivery.eventId)))
			.returning({
				id: outboxDelivery.id,
				handler: outboxDelivery.handler,
				attempts: outboxDelivery.attempts,
				eventId: outboxEvent.id,
				kind: outboxEvent.kind,
				type: outboxEvent.type,
				payload: outboxEvent.payload,
				occurredAt: outboxEvent.occurredAt,
				traceParent: outboxEvent.traceParent
			});
	}

	/**
	 * Runs one delivery in a span of its own, linked to the trace of the request that recorded
	 * the event. A link rather than a parent: the delivery may come much later, or be retried.
	 */
	function deliver(delivery: ClaimedDelivery) {
		return tracer.startActiveSpan(
			`outbox ${delivery.handler}`,
			{
				kind: SpanKind.CONSUMER,
				links: linkTo(delivery.traceParent),
				attributes: {
					'messaging.system': 'outbox',
					'messaging.operation.type': 'process',
					'messaging.message.id': delivery.eventId,
					'app.outbox.event_type': delivery.type,
					'app.outbox.handler': delivery.handler,
					'app.outbox.attempt': delivery.attempts
				}
			},
			async (span) => {
				try {
					await attempt(delivery, span);
				} finally {
					span.end();
				}
			}
		);
	}

	/** Runs one delivery's handler, and records how it went. */
	async function attempt(delivery: ClaimedDelivery, span: Span) {
		// Only while this worker still holds it: if its lease ran out, another worker has it now.
		const stillOurs = and(
			eq(outboxDelivery.id, delivery.id),
			eq(outboxDelivery.attempts, delivery.attempts)
		);
		const started = performance.now();
		const measure = (outcome: DeliveryOutcome) =>
			recordDelivery({
				handler: delivery.handler,
				eventType: delivery.type,
				outcome,
				seconds: secondsSince(started)
			});

		try {
			const handler = handlers[delivery.type]?.[delivery.handler] as
				EventHandler<unknown> | undefined;
			if (!handler) {
				throw new PermanentFailure(`No handler "${delivery.handler}" for ${delivery.type}`);
			}
			await handler(delivery.payload, {
				eventId: delivery.eventId,
				occurredAt: delivery.occurredAt
			});
			await db
				.update(outboxDelivery)
				.set({ status: 'done', finishedAt: sql`now()`, lastError: null })
				.where(stillOurs);
			// Once saved: if saving fails, the delivery will run again, and counts as a retry below.
			measure('done');
		} catch (caught) {
			const error = caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught);
			span.recordException(caught instanceof Error ? caught : error);
			span.setStatus({ code: SpanStatusCode.ERROR });
			const where = {
				handler: delivery.handler,
				eventType: delivery.type,
				eventId: delivery.eventId,
				attempt: delivery.attempts
			};

			if (!(caught instanceof PermanentFailure) && delivery.attempts < settings.maxAttempts) {
				measure('retry');
				const delay = settings.retryDelaySeconds(delivery.attempts);
				await db
					.update(outboxDelivery)
					.set({
						availableAt: sql`now() + ${delay}::int * interval '1 second'`,
						lastError: error
					})
					.where(stillOurs);
				log.warn('Outbox: a handler failed; retrying', {
					...where,
					retryInSeconds: delay,
					err: caught
				});
				return;
			}

			measure('dead');
			log.error('Outbox: gave up on a handler', { ...where, err: caught });
			await db.transaction(async (tx) => {
				await tx
					.update(outboxDelivery)
					.set({ status: 'dead', finishedAt: sql`now()`, lastError: error })
					.where(stillOurs);
				// A failure to handle a failure is only logged, so failures cannot loop.
				if (delivery.type === DELIVERY_GAVE_UP) return;
				const gaveUp: DeliveryGaveUp = {
					type: DELIVERY_GAVE_UP,
					eventId: delivery.eventId,
					handler: delivery.handler,
					attempts: delivery.attempts,
					error,
					event: delivery.payload as DeliveryGaveUp['event']
				};
				await recordEvent(tx, newId, 'application', gaveUp);
			});
		}
	}

	/** Deletes events whose deliveries are all done, or dead for long enough. */
	async function prune() {
		await db.execute(sql`
			delete from ${outboxEvent} e
			where e.dispatched_at < now() - ${settings.keepDoneDays}::int * interval '1 day'
			and not exists (
				select 1 from ${outboxDelivery} d
				where d.event_id = e.id
				and (d.status = 'pending'
					or (d.status = 'dead'
						and d.finished_at > now() - ${settings.keepDeadDays}::int * interval '1 day'))
			)
		`);
	}

	/** What is waiting, for the metrics (./metrics.ts). Measured by the database's clock. */
	async function queueState(): Promise<QueueState> {
		const [deliveries] = await db
			.select({
				due: sql<number>`count(*)::int`,
				lagSeconds: secondsSinceEarliest(outboxDelivery.availableAt)
			})
			.from(outboxDelivery)
			.where(
				and(eq(outboxDelivery.status, 'pending'), lte(outboxDelivery.availableAt, sql`now()`))
			);
		const [events] = await db
			.select({ lagSeconds: secondsSinceEarliest(outboxEvent.occurredAt) })
			.from(outboxEvent)
			.where(isNull(outboxEvent.dispatchedAt));
		return {
			due: deliveries?.due ?? 0,
			lagSeconds: Math.max(deliveries?.lagSeconds ?? 0, events?.lagSeconds ?? 0, 0)
		};
	}

	/**
	 * One round: dispatches new events, then runs the deliveries that are due, one at a time.
	 * Returns how much it found to do, so a busy worker goes straight on to the next round.
	 */
	async function runOnce() {
		const dispatched = await dispatch();
		const claimed = await claim();
		for (const delivery of claimed) await deliver(delivery);
		return dispatched + claimed.length;
	}

	let running = false;
	let loop: Promise<void> | undefined;
	let nudged = false;
	let wakeUp = () => {};
	let lastPrune = 0;

	/** Waits for the next poll, or until `wake` is called. */
	const idle = () =>
		new Promise<void>((resolve) => {
			if (nudged) return resolve();
			const timer = setTimeout(resolve, settings.pollMilliseconds);
			wakeUp = () => {
				clearTimeout(timer);
				resolve();
			};
		});

	return {
		runOnce,
		prune,
		queueState,

		/** Starts a new round as soon as the current one ends. Called when an event is recorded. */
		wake() {
			nudged = true;
			wakeUp();
		},

		/** Keeps running rounds until `stop`. */
		start() {
			if (loop) return;
			running = true;
			loop = (async () => {
				while (running) {
					nudged = false;
					let busy = false;
					try {
						busy = (await runOnce()) > 0;
						if (Date.now() - lastPrune > 60 * 60 * 1000) {
							await prune();
							lastPrune = Date.now();
						}
					} catch (caught) {
						log.error('Outbox: a round failed; trying again at the next one', { err: caught });
					}
					if (running && !busy) await idle();
				}
			})();
		},

		/** Finishes the current round, then stops. */
		async stop() {
			running = false;
			wakeUp();
			await loop;
			loop = undefined;
		}
	};
}

export type OutboxWorker = ReturnType<typeof makeOutboxWorker>;
