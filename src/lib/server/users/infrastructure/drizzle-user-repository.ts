import { eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import { siteRoles, STAFF_ROLE } from '#lib/server/shared/actor.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import type { UserRepository } from '../application/ports/user-repository.ts';

/** What staff commands decide on, from Better Auth's user table. */
export function makeDrizzleUserRepository(db: Database): UserRepository {
	return {
		get: async (id) => {
			const [row] = await db
				.select({ id: user.id, role: user.role, banned: user.banned })
				.from(user)
				.where(eq(user.id, id));
			return (
				row && {
					id: row.id as UserId,
					isStaff: siteRoles(row.role).includes(STAFF_ROLE),
					banned: row.banned ?? false
				}
			);
		}
	};
}
