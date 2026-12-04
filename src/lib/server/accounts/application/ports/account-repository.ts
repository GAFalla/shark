import type { UserId } from '#lib/server/shared/ids.ts';
import type { AccountMembership, PersonName } from '../../domain/account.ts';

// The write side: what commands need to change accounts, and to read what they decide on.

export type AccountRepository = {
	/** The workspaces the user belongs to, with their owners and members counted. */
	membershipsOf(userId: UserId): Promise<AccountMembership[]>;
	rename(userId: UserId, name: PersonName): Promise<void>;
	/**
	 * Deletes the user. Their sessions, sign-in details, memberships and notes go with them;
	 * workspaces they leave empty are deleted by the workspaces feature, reacting to the event.
	 */
	delete(userId: UserId): Promise<void>;
};
