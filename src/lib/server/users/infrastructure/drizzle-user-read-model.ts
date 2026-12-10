import { asc, count, eq, ilike, or } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { member, user } from '#lib/server/db/schema.ts';
import { siteRoles, STAFF_ROLE } from '#lib/server/shared/actor.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import type { UserReadModel } from '../application/ports/user-read-model.ts';

/** `text` as a LIKE pattern that finds it anywhere, with its own `%`, `_` and `\` taken literally. */
function containing(text: string) {
	return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

/**
 * The staff list of users, from Better Auth's user and member tables. Neither belongs to one
 * workspace, so no workspace scope applies.
 */
export function makeDrizzleUserReadModel(db: Database): UserReadModel {
	return {
		search: async (text, limit) => {
			const pattern = containing(text);
			const rows = await db
				.select({
					id: user.id,
					name: user.name,
					email: user.email,
					emailVerified: user.emailVerified,
					role: user.role,
					banned: user.banned,
					banReason: user.banReason,
					joinedAt: user.createdAt,
					workspaces: count(member.id)
				})
				.from(user)
				.leftJoin(member, eq(member.userId, user.id))
				.where(text ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined)
				.groupBy(user.id)
				.orderBy(asc(user.name), asc(user.email))
				.limit(limit);

			return rows.map(({ role, banned, banReason, ...row }) => ({
				...row,
				id: row.id as UserId,
				isStaff: siteRoles(role).includes(STAFF_ROLE),
				banned: banned ?? false,
				banReason: banned ? banReason : null
			}));
		}
	};
}
