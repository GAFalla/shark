import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import { makeBanUser } from './application/commands/ban-user.ts';
import { makeUnbanUser } from './application/commands/unban-user.ts';
import type { Bans } from './application/ports/bans.ts';
import { makeFindUsers } from './application/queries/find-users.ts';
import { makeBetterAuthBans } from './infrastructure/better-auth-bans.ts';
import { makeDrizzleUserReadModel } from './infrastructure/drizzle-user-read-model.ts';
import { makeDrizzleUserRepository } from './infrastructure/drizzle-user-repository.ts';

// The users feature as the rest of the app sees it: staff finding people's accounts, and
// banning and unbanning them. Every use case is for staff only. Entry points import from this
// file only.

/**
 * Plugs the adapters into the use cases. `db` is the app's database or a transaction inside it.
 * Tests may replace the bans, which Better Auth makes for a request.
 */
export function makeUsers(deps: { db: Database; bans?: Bans }) {
	const bans = deps.bans ?? makeBetterAuthBans();
	const userReadModel = makeDrizzleUserReadModel(deps.db);
	const userRepository = makeDrizzleUserRepository(deps.db);

	return {
		findUsers: makeFindUsers({ userReadModel }),
		banUser: makeBanUser({ userRepository, bans }),
		unbanUser: makeUnbanUser({ userRepository, bans })
	};
}

/** The users feature on the app's database, for the entry points. */
export const users = makeUsers({ db: appDatabase });

export { USERS_SHOWN } from './application/queries/find-users.ts';
export type { UserSummary } from './application/ports/user-read-model.ts';
/** The rules for valid input, which the forms' schemas repeat (src/validation-rules.db.spec.ts). */
export { BAN_REASON_MAX_LENGTH, banReason } from './domain/user.ts';
export { userId } from '#lib/server/shared/ids.ts';
