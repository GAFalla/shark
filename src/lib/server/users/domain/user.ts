import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import type { UserId } from '#lib/server/shared/ids.ts';

// People's accounts, as staff look after them: across every workspace, not inside one. Better
// Auth keeps the accounts; this feature decides what staff may do to them.

/** What a staff command decides on about a user. */
export type User = {
	readonly id: UserId;
	/** Whether they are staff themselves. */
	readonly isStaff: boolean;
	/** Whether they are banned: signed out everywhere, and unable to sign in. */
	readonly banned: boolean;
};

/** The longest a ban's reason may be. */
export const BAN_REASON_MAX_LENGTH = 200;

/** Why someone was banned, for other staff to read. The banned person never sees it. */
export type BanReason = Brand<string, 'BanReason'>;

/** Checks a ban's reason: trimmed, not empty, and at most BAN_REASON_MAX_LENGTH characters. */
export function banReason(value: string): BanReason {
	const reason = value.trim();
	if (!reason) throw new ValidationError('A ban needs a reason');
	if (reason.length > BAN_REASON_MAX_LENGTH) {
		throw new ValidationError(`A ban's reason may be at most ${BAN_REASON_MAX_LENGTH} characters`);
	}
	return reason as BanReason;
}
