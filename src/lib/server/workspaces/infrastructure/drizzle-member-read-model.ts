import { eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { member, user } from '#lib/server/db/schema.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import type { MemberReadModel } from '../application/ports/member-read-model.ts';
import { memberId } from '../domain/member.ts';
import { workspaceRole } from '../domain/workspace.ts';

const rank = { owner: 0, admin: 1, member: 2 };

/** Members with their names, from Better Auth's member and user tables. */
export function makeDrizzleMemberReadModel(db: Database): MemberReadModel {
	return {
		listInWorkspace: async (workspaceId) => {
			const rows = await db
				.select({
					id: member.id,
					userId: member.userId,
					name: user.name,
					email: user.email,
					role: member.role
				})
				.from(member)
				.innerJoin(user, eq(member.userId, user.id))
				.where(eq(member.organizationId, workspaceId));

			return rows
				.map((row) => ({
					...row,
					id: memberId(row.id),
					userId: row.userId as UserId,
					role: workspaceRole(row.role)
				}))
				.sort((a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name));
		}
	};
}
