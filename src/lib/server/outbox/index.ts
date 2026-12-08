import postgres from 'postgres';
import { DATABASE_URL } from '$app/env/private';
import { db } from '#lib/server/db/index.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { OUTBOX_CHANNEL } from './event-recorder.ts';
import type { EventHandlers } from './handlers.ts';
import { observeQueue } from './metrics.ts';
import { makeOutboxWorker, type OutboxWorker } from './worker.ts';

// The outbox: events recorded in a command's transaction, handed to their handlers after it
// commits, with retries. See "Events and the outbox" in AGENTS.md.

export { DELIVERY_GAVE_UP, type DeliveryGaveUp } from './application-events.ts';
export { PermanentFailure } from './errors.ts';
export { makeEventRecorder } from './event-recorder.ts';
export type { EventContext, EventHandler, EventHandlers } from './handlers.ts';
// For tests that run the worker on a transaction; the app starts it with startOutbox.
export { makeOutboxWorker } from './worker.ts';

/** The running worker, kept across reloads of this module in `pnpm dev`. */
const running = Symbol.for('shark.outbox');
type Running = { worker: OutboxWorker; listener: postgres.Sql; stopObserving: () => void };
const global = globalThis as { [running]?: Running };

/**
 * Starts delivering events to `handlers`, until the server shuts down. Called once, from `init`
 * in src/hooks.server.ts. Recording an event wakes the worker through a Postgres notification;
 * without one it looks for work every few seconds, which is how retries come due.
 */
export async function startOutbox<Event extends { readonly type: string }>(
	handlers: EventHandlers<Event>
) {
	await stopOutbox();

	const worker = makeOutboxWorker({ db, handlers, newId: newUuid });
	// Listening holds a connection of its own.
	const listener = postgres(DATABASE_URL, { max: 1, onnotice: () => {} });
	await listener.listen(OUTBOX_CHANNEL, () => worker.wake());
	worker.start();
	// What is waiting goes to the metrics, when they are on (src/lib/server/metrics.ts).
	const stopObserving = observeQueue(worker.queueState);
	global[running] = { worker, listener, stopObserving };
}

/** Lets the current round finish, then stops. */
export async function stopOutbox() {
	const current = global[running];
	if (!current) return;
	global[running] = undefined;
	current.stopObserving();
	await current.worker.stop();
	await current.listener.end({ timeout: 5 });
}

// The server announces this when the host asks it to stop. See src/lib/server/db/index.ts.
process.on('sveltekit:shutdown', () => void stopOutbox());
