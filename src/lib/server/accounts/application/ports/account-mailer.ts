import type { PasswordChanged } from '../../domain/events.ts';

// The emails about accounts. The adapter writes them, in the language the event carries, and
// waits until the mail server has them: when it throws, the outbox tries again.

export type AccountMailer = {
	/** Tells the person their password was changed, with a way to reset it if it was not them. */
	sendPasswordChanged(event: PasswordChanged): Promise<void>;
};
