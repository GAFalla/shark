import { sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { outboxEvent } from '#lib/server/db/schema.ts';
import type { DomainEvent, EventRecorder, Json } from '#lib/server/shared/events.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { currentTraceParent } from '#lib/server/tracing.ts';

/** The Postgres channel that wakes the outbox worker when an event is recorded. */
export const OUTBOX_CHANNEL = 'outbox';

/** Anything the outbox can store: a type and plain JSON. */
type StorableEvent = { readonly type: string; readonly [key: string]: Json };

/**
 * Stores an event in the outbox. `db` must be the transaction of the change it describes, so
 * both are saved or neither is. The notification is sent by Postgres only when that
 * transaction commits.
 */
export async function recordEvent(
	db: Database,
	newId: IdGenerator,
	kind: 'domain' | 'application',
	event: StorableEvent
) {
	await db.insert(outboxEvent).values({
		id: newId(),
		kind,
		type: event.type,
		payload: event,
		// So its deliveries' spans link back to the request that recorded it.
		traceParent: currentTraceParent()
	});
	await db.execute(sql`select pg_notify(${OUTBOX_CHANNEL}, '')`);
}

/**
 * A recorder of a feature's domain events, for its unit of work. Build it on the unit of work's
 * transaction, never on the app's database: on its own it would save an event even when the
 * change it describes is rolled back.
 */
export function makeEventRecorder<Event extends DomainEvent>(
	tx: Database,
	newId: IdGenerator
): EventRecorder<Event> {
	return { record: (event) => recordEvent(tx, newId, 'domain', event) };
}
