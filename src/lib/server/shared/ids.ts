import type { Brand } from './brand.ts';
import { ValidationError } from './errors.ts';

// Identities. Every id the app creates is a UUID (version 7: random, but starting with the time,
// so new rows sort in the order they were made and indexes stay compact).

/** Makes a new UUID. A port: src/lib/server/uuid.ts implements it, tests pass a fixed one. */
export type IdGenerator = () => string;

/**
 * The id of a user. Comes from the session (see `actorFor` in src/lib/server/access.ts), or from
 * staff choosing someone, checked with `userId`.
 */
export type UserId = Brand<string, 'UserId'>;

/** The id of a workspace (an organization in Better Auth and the database). */
export type WorkspaceId = Brand<string, 'WorkspaceId'>;

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

/** Whether a value is written as a UUID. */
export function isUuid(value: string) {
	return uuidPattern.test(value);
}

/** Checks that a value is a workspace id. */
export function workspaceId(value: string): WorkspaceId {
	if (!isUuid(value)) throw new ValidationError('A workspace id must be a UUID');
	return value as WorkspaceId;
}

/** Checks that a value is a user id. */
export function userId(value: string): UserId {
	if (!isUuid(value)) throw new ValidationError('A user id must be a UUID');
	return value as UserId;
}
