import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import type { WorkspaceId } from '#lib/server/shared/ids.ts';

// A person's account: their name, and the sign-in details Better Auth keeps for them (email
// address and password). Better Auth's user table stores it.

// The rule for a name is shared, since Better Auth applies it on sign-up too.
export {
	PERSON_NAME_MAX_LENGTH,
	personName,
	type PersonName
} from '#lib/server/shared/person-name.ts';

/** A workspace the account belongs to, with what deleting the account would do to it. */
export type AccountMembership = {
	readonly workspaceId: WorkspaceId;
	readonly workspaceName: string;
	readonly role: WorkspaceRole;
	/** How many owners the workspace has, this account included if it is one. */
	readonly owners: number;
	/** How many members it has, this account included. */
	readonly members: number;
};

/** The address given is the one the account already has. */
export class SameEmailError extends ValidationError {
	override name = 'SameEmailError';
}

/** The password given is not the account's. */
export class WrongPasswordError extends ValidationError {
	override name = 'WrongPasswordError';
}
