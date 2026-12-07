import type postgres from 'postgres';

// What `pnpm outbox:failed` and `pnpm outbox:retry` do, kept apart from the command line so
// src/lib/server/outbox/outbox-scripts.db.spec.ts can run them in a transaction it rolls back.
// The tables are described in src/lib/server/db/outbox.schema.ts.

type Sql = postgres.Sql | postgres.TransactionSql;

export type FailedDelivery = {
	id: string;
	/** `dead` once the outbox gave up; `retrying` while it is still trying after a failure. */
	state: 'dead' | 'retrying';
	eventType: string;
	handler: string;
	attempts: number;
	lastError: string | null;
	/** When it gave up, or when it will next try. */
	at: Date;
};

/**
 * The deliveries that have failed: those the outbox gave up on, then those it is still
 * retrying, newest first. Never the events themselves, which hold people's details.
 */
export function failedDeliveries(sql: Sql) {
	return sql<FailedDelivery[]>`
		select d.id, case when d.status = 'dead' then 'dead' else 'retrying' end as state,
			e.type as "eventType", d.handler, d.attempts, d.last_error as "lastError",
			coalesce(d.finished_at, d.available_at) as at
		from outbox_delivery d
		join outbox_event e on e.id = d.event_id
		where d.status = 'dead' or (d.status = 'pending' and d.last_error is not null)
		order by d.status = 'dead' desc, coalesce(d.finished_at, d.available_at) desc`;
}

/**
 * Puts dead deliveries back in the queue, as if new: these ids, or all of them. The worker takes
 * them at once. Returns the ids it put back; an id that is not a dead delivery is left alone.
 */
export async function retryDeliveries(sql: Sql, which: string[] | 'all') {
	const retried = await sql<{ id: string }[]>`
		update outbox_delivery
		set status = 'pending', attempts = 0, available_at = now(), finished_at = null
		where status = 'dead' ${which === 'all' ? sql`` : sql`and id::text in ${sql(which)}`}
		returning id`;
	// Wakes the workers, as recording an event does (src/lib/server/outbox/event-recorder.ts).
	if (retried.length) await sql`select pg_notify('outbox', '')`;
	return retried.map((row) => row.id);
}
