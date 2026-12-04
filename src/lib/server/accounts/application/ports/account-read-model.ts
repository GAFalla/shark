import type { UserId } from '#lib/server/shared/ids.ts';
import type { AccountMembership } from '../../domain/account.ts';

// The read side: what the account page shows.

export type AccountReadModel = {
	/** The workspaces the user belongs to, with their owners and members counted. */
	membershipsOf(userId: UserId): Promise<AccountMembership[]>;
};
