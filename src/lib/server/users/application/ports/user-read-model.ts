import type { UserId } from '#lib/server/shared/ids.ts';

// The read side: what the staff pages show about users. It never changes anything.

/** A user as the staff list shows them. */
export type UserSummary = {
	readonly id: UserId;
	readonly name: string;
	readonly email: string;
	/** Whether they have confirmed their email address, which signing in needs. */
	readonly emailVerified: boolean;
	readonly isStaff: boolean;
	readonly banned: boolean;
	/** Why they were banned, if they are. */
	readonly banReason: string | null;
	readonly joinedAt: Date;
	/** How many workspaces they belong to. */
	readonly workspaces: number;
};

export type UserReadModel = {
	/**
	 * Users whose name or email address contains `text`, ignoring case, by name; every user
	 * when it is empty. At most `limit` of them.
	 */
	search(text: string, limit: number): Promise<UserSummary[]>;
};
