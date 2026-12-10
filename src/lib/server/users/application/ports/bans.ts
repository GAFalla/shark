import type { UserId } from '#lib/server/shared/ids.ts';
import type { BanReason } from '../../domain/user.ts';

// Banning, which Better Auth does: it keeps the ban, ends the user's sessions, and refuses to
// sign them in. It acts for the staff member making the request, through their session.

export type Bans = {
	/** Bans the user until they are unbanned, and signs them out everywhere. */
	ban(id: UserId, reason: BanReason): Promise<void>;
	/** Lifts the user's ban, so they can sign in again. */
	unban(id: UserId): Promise<void>;
};
