import type { Database } from '#lib/server/db/index.ts';
import type { AccountReadModel } from '../application/ports/account-read-model.ts';
import { membershipsOf } from './account-memberships.ts';

/** Accounts from Better Auth's tables, for the account page. */
export function makeDrizzleAccountReadModel(db: Database): AccountReadModel {
	return {
		membershipsOf: (userId) => membershipsOf(db, userId)
	};
}
