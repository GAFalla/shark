/** About the event being handled, beyond the event itself. */
export type EventContext = { readonly eventId: string; readonly occurredAt: Date };

/**
 * Reacts to one event, after the transaction that recorded it has committed. It may run more
 * than once for the same event (after a crash, or when it timed out but had in fact worked), so
 * it must be safe to repeat, or at worst repeat something harmless such as an email.
 */
export type EventHandler<Event> = (event: Event, context: EventContext) => Promise<unknown>;

/**
 * Who reacts to what: for each event type, its handlers by name. The names are stored with each
 * delivery, so renaming a handler strands deliveries still waiting under the old name.
 */
export type EventHandlers<Event extends { readonly type: string }> = {
	readonly [Type in Event['type']]?: Readonly<
		Record<string, EventHandler<Extract<Event, { readonly type: Type }>>>
	>;
};

/** `EventHandlers` for any events, as the worker sees them. */
export type AnyEventHandlers = {
	readonly [type: string]: Readonly<Record<string, EventHandler<never>>> | undefined;
};
