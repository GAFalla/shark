import { sql } from 'drizzle-orm';
import {
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';

// The outbox: events waiting to be handled, and each handler's delivery of each one. Written and
// read only by src/lib/server/outbox/. See "Events and the outbox" in AGENTS.md.

/** An event a command or the outbox itself recorded. Deleted some days after it is handled. */
export const outboxEvent = pgTable(
	'outbox_event',
	{
		id: uuid('id').primaryKey(),
		/** `domain` for a business fact a use case recorded, `application` for the outbox's own. */
		kind: text('kind').$type<'domain' | 'application'>().notNull(),
		type: text('type').notNull(),
		/** The event itself, type included. */
		payload: jsonb('payload').notNull(),
		occurredAt: timestamp('occurred_at', { withTimezone: true }).defaultNow().notNull(),
		/** When its deliveries were created, one per handler listed for its type. */
		dispatchedAt: timestamp('dispatched_at', { withTimezone: true }),
		/**
		 * The trace of the request that recorded it, as a W3C `traceparent`, so each delivery's
		 * span links back to it. Empty when tracing is off. See src/lib/server/tracing.ts.
		 */
		traceParent: text('trace_parent')
	},
	(table) => [
		index('outbox_event_undispatched_idx')
			.on(table.occurredAt)
			.where(sql`${table.dispatchedAt} is null`)
	]
);

/** One handler's delivery of one event. Each is tried, and retried, on its own. */
export const outboxDelivery = pgTable(
	'outbox_delivery',
	{
		id: uuid('id').primaryKey(),
		eventId: uuid('event_id')
			.notNull()
			.references(() => outboxEvent.id, { onDelete: 'cascade' }),
		/** The handler's name in src/lib/server/event-handlers.ts. */
		handler: text('handler').notNull(),
		/** `pending` until it works (`done`) or the outbox gives up on it (`dead`). */
		status: text('status').$type<'pending' | 'done' | 'dead'>().default('pending').notNull(),
		attempts: integer('attempts').default(0).notNull(),
		/** When it may next be tried. Claiming it pushes this forward, as a lease. */
		availableAt: timestamp('available_at', { withTimezone: true }).defaultNow().notNull(),
		lastError: text('last_error'),
		finishedAt: timestamp('finished_at', { withTimezone: true })
	},
	(table) => [
		uniqueIndex('outbox_delivery_eventId_handler_idx').on(table.eventId, table.handler),
		index('outbox_delivery_due_idx')
			.on(table.availableAt)
			.where(sql`${table.status} = 'pending'`)
	]
);
