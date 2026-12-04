import type { EmailAddress } from '#lib/server/shared/email-address.ts';

// The signed-in user's sign-in details, which Better Auth keeps: their password and email
// address. It acts for the request being handled, through its session.

export type Credentials = {
	/** Whether this is the user's password. */
	checkPassword(password: string): Promise<boolean>;
	/**
	 * Changes the password, signing the user out everywhere else. Returns false if `current`
	 * is not their password.
	 */
	changePassword(current: string, next: string): Promise<boolean>;
	/**
	 * Starts changing the email address: a link goes to the current address to approve it,
	 * then one to the new address to confirm it. The address changes only then.
	 */
	requestEmailChange(email: EmailAddress): Promise<void>;
	/** Ends the session in this browser. */
	signOut(): Promise<void>;
};
