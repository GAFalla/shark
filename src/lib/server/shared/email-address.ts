import type { Brand } from './brand.ts';
import { ValidationError } from './errors.ts';

/** An email address, trimmed and in lower case, so one address is always written one way. */
export type EmailAddress = Brand<string, 'EmailAddress'>;

/** Checks that a value looks like an email address, and writes it the one way. */
export function emailAddress(value: string): EmailAddress {
	const address = value.trim().toLowerCase();
	// Deliberately loose: the only real test of an address is whether email reaches it.
	if (!/^[^\s@]+@[^\s@]+$/.test(address) || address.length > 254) {
		throw new ValidationError('Not an email address');
	}
	return address as EmailAddress;
}
