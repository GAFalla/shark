// Events: facts about what has happened, such as "an invitation was sent". A command records
// them in the same transaction as the change they describe, so either both are saved or neither
// is. After the transaction commits, the outbox (src/lib/server/outbox/) hands each one to the
// handlers listed for it in src/lib/server/event-handlers.ts, retrying those that fail.

/** What an event may hold: plain JSON, since it is stored and read back. Dates are ISO strings. */
export type Json =
	string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };

/**
 * A business fact in the past tense, defined in a feature's `domain/events.ts`. `type` is the
 * feature's name and the fact: `workspaces.invitation_sent`.
 */
export type DomainEvent = { readonly type: `${string}.${string}`; readonly [key: string]: Json };

/**
 * Records events in the transaction of the unit of work it belongs to. A feature's commands get
 * one typed with that feature's events only, so they cannot record anyone else's.
 */
export type EventRecorder<Event extends DomainEvent> = {
	record(event: Event): Promise<void>;
};
