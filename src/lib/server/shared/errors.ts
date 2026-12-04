// Errors the inner layers throw. They know nothing about HTTP: src/lib/server/http.ts turns them
// into responses, and the access wrappers apply it to every remote function.
//
// Errors are the one place the inner layers use classes, because callers tell them apart with
// `instanceof`. Their messages are for logs; what a visitor reads comes from messages/.

/** The base of every error a use case throws on purpose. */
export class DomainError extends Error {
	override name = 'DomainError';
}

/**
 * What was asked for does not exist, or this actor may not know that it does. The two look the
 * same from outside, so nobody can find out about other people's records by guessing ids.
 */
export class NotFoundError extends DomainError {
	override name = 'NotFoundError';

	constructor(what: string) {
		super(`${what} not found`);
	}
}

/**
 * Something given to a use case breaks a rule about what is valid, such as an empty note. The
 * entry point's schema normally catches it first with a friendlier message; this is the rule
 * itself, which holds whoever calls the use case.
 */
export class ValidationError extends DomainError {
	override name = 'ValidationError';
}

/**
 * The actor may see this but not do this to it, such as deleting another member's note. Only
 * for things the actor can already see: for anything else, use NotFoundError, so nobody learns
 * that it exists.
 */
export class ForbiddenError extends DomainError {
	override name = 'ForbiddenError';
}

/**
 * The actor has tried this too often and must wait, such as guessing their password. Use it for
 * limits a use case enforces or meets; Better Auth's own limits on signing in are handled where
 * it is called.
 */
export class TooManyAttemptsError extends DomainError {
	override name = 'TooManyAttemptsError';

	constructor(
		what: string,
		/** Seconds until they may try again, if known. */
		readonly retryAfter?: number
	) {
		super(`Too many attempts to ${what}`);
	}
}
