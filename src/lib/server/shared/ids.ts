import type { Brand } from './brand.ts';

// Identities. Every id the app creates is a UUID (version 7: random, but starting with the time,
// so new rows sort in the order they were made and indexes stay compact).

/** Makes a new UUID. A port: src/lib/server/uuid.ts implements it, tests pass a fixed one. */
export type IdGenerator = () => string;

/** The id of a user. Comes only from the session (see `toActor` in src/lib/server/access.ts). */
export type UserId = Brand<string, 'UserId'>;

/** The id of a workspace (an organization in Better Auth and the database). */
export type WorkspaceId = Brand<string, 'WorkspaceId'>;

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

/** Whether a value is written as a UUID. */
export function isUuid(value: string) {
	return uuidPattern.test(value);
}
