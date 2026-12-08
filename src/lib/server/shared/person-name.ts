import type { Brand } from './brand.ts';
import { ValidationError } from './errors.ts';

// Shared, like email addresses, because the rule holds wherever a name is written: the accounts
// feature when someone renames themselves, and Better Auth when someone signs up (its database
// hooks in src/lib/server/auth.ts run this check).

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
