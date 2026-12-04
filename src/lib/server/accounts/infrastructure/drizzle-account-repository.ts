import { eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import type { AccountRepository } from '../application/ports/account-repository.ts';
import { membershipsOf } from './account-memberships.ts';

/** Accounts in Better Auth's user table. */
export function makeDrizzleAccountRepository(db: Database): AccountRepository {
	return {
		membershipsOf: (userId) => membershipsOf(db, userId),

		rename: async (userId, name) => {
			await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, userId));
		},

		delete: async (userId) => {
			await db.delete(user).where(eq(user.id, userId));
		}
	};
}
