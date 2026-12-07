import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';

// What happens to accounts that something else reacts to (src/lib/server/event-handlers.ts).

/**
 * Someone deleted their account. Each workspace they were in is listed, with whether it had
 * nobody else and so is to be deleted too.
 */
export type AccountDeleted = {
	readonly type: 'accounts.account_deleted';
	readonly actor: { readonly id: UserId; readonly name: string };
	readonly memberships: readonly {
		readonly workspaceId: WorkspaceId;
		readonly role: WorkspaceRole;
		readonly abandoned: boolean;
	}[];
};

/**
 * Someone changed their password. They are emailed, so a change they did not make does not go
 * unnoticed.
 */
export type PasswordChanged = {
	readonly type: 'accounts.password_changed';
	readonly actor: { readonly id: UserId; readonly name: string };
	/** Their address when it happened. */
	readonly email: string;
	/** ISO 8601. */
	readonly changedAt: string;
	/** Their language, for the email. */
	readonly locale: string;
};

export type AccountEvent = AccountDeleted | PasswordChanged;
