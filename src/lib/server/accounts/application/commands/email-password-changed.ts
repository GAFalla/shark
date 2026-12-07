import type { PasswordChanged } from '../../domain/events.ts';
import type { AccountMailer } from '../ports/account-mailer.ts';

/** Reacts to `PasswordChanged` by emailing the person. It takes the event, not an actor. */
export function makeEmailPasswordChanged({
	accountMailer
}: {
	accountMailer: Pick<AccountMailer, 'sendPasswordChanged'>;
}) {
	return (event: PasswordChanged) => accountMailer.sendPasswordChanged(event);
}
