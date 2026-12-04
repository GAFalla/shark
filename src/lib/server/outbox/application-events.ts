import type { DomainEvent } from '#lib/server/shared/events.ts';

// Application events: facts about the app's own machinery rather than the business. Only the
// outbox records them. A feature that cares reacts by calling one of its own commands, which
// records a domain event if the fact matters to the business.

export const DELIVERY_GAVE_UP = 'outbox.delivery_gave_up';

/**
 * The outbox gave up on delivering an event to one handler: its retries ran out, or it threw
 * `PermanentFailure`. Recorded in the same transaction that marks the delivery dead. When a
 * handler of this event gives up in turn, the outbox only logs it, so failures cannot loop.
 */
export type DeliveryGaveUp<Event extends DomainEvent = DomainEvent> = {
	readonly type: typeof DELIVERY_GAVE_UP;
	readonly eventId: string;
	/** The handler that failed, by its name in src/lib/server/event-handlers.ts. */
	readonly handler: string;
	readonly attempts: number;
	readonly error: string;
	/** The event it could not deliver. */
	readonly event: Event;
};
