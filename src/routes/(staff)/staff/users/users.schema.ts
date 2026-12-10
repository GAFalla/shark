import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in users.remote.ts and the forms' client-side checks.

/** The longest a ban's reason may be (`banReason` in src/lib/server/users/). */
const BAN_REASON_MAX_LENGTH = 200;

/** The longest search the page sends. */
export const SEARCH_MAX_LENGTH = 100;

/** What the users list is searching for: part of a name or an email address, or nothing. */
const search = v.optional(v.pipe(v.string(), v.maxLength(SEARCH_MAX_LENGTH)), '');

export const userSearchSchema = v.object({ search });

export const banSchema = v.object({
	userId: v.pipe(v.string(), v.uuid()),
	reason: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.users_ban_reason_required()),
		v.maxLength(BAN_REASON_MAX_LENGTH, () =>
			m.users_ban_reason_too_long({ max: BAN_REASON_MAX_LENGTH })
		)
	),
	// The list the change was made from, so the answer brings it up to date.
	search
});

export const unbanSchema = v.object({ userId: v.pipe(v.string(), v.uuid()), search });
