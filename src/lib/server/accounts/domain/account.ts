import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import type { WorkspaceId } from '#lib/server/shared/ids.ts';

// A person's account: their name, and the sign-in details Better Auth keeps for them (email
// address and password). Better Auth's user table stores it.

/** A person's name, as others in their workspaces see it. */
export type PersonName = Brand<string, 'PersonName'>;

export const PERSON_NAME_MAX_LENGTH = 100;

/** Checks a person's name against the rules, and trims it. */
export function personName(value: string): PersonName {
	const name = value.trim();
	if (!name) throw new ValidationError('A person needs a name');
	if (name.length > PERSON_NAME_MAX_LENGTH) {
		throw new ValidationError(`A name cannot be longer than ${PERSON_NAME_MAX_LENGTH}`);
	}
	return name as PersonName;
}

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
