import type { Actor } from '#lib/server/shared/actor.ts';
import { emailAddress } from '#lib/server/shared/email-address.ts';
import { SameEmailError } from '../../domain/account.ts';
import type { Credentials } from '../ports/credentials.ts';

/**
 * Starts moving the actor's account to another email address. The current address approves
 * it, then the new one confirms it. Whether the new address already has an account is not
 * revealed: then no link is sent.
 */
export function makeRequestEmailChange({
	credentials
}: {
	credentials: Pick<Credentials, 'requestEmailChange'>;
}) {
	return async (actor: Actor, input: { email: string }) => {
		const email = emailAddress(input.email);
		if (email === emailAddress(actor.email)) {
			throw new SameEmailError("That is already the account's address");
		}
		await credentials.requestEmailChange(email);
	};
}
