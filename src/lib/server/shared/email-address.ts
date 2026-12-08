import type { Brand } from './brand.ts';
import { ValidationError } from './errors.ts';

/** An email address, trimmed and in lower case, so one address is always written one way. */
export type EmailAddress = Brand<string, 'EmailAddress'>;

/**
 * The addresses Better Auth accepts (Zod's `z.email()`, which it checks on sign-up, sign-in and
 * every change of address). One it refuses can never belong to an account, so the app refuses it
 * everywhere, invitations included. src/validation-rules.db.spec.ts asks Better Auth and fails if
 * the two disagree.
 */
const pattern =
	/^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

/** The longest an address can be (RFC 5321). */
export const EMAIL_ADDRESS_MAX_LENGTH = 254;

/** Checks that a value is an email address, and writes it the one way. */
export function emailAddress(value: string): EmailAddress {
	const address = value.trim().toLowerCase();
	if (!pattern.test(address) || address.length > EMAIL_ADDRESS_MAX_LENGTH) {
		throw new ValidationError('Not an email address');
	}
	return address as EmailAddress;
}
