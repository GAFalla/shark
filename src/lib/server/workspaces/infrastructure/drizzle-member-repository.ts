import { and, count, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { member, user } from '#lib/server/db/schema.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import type { MemberRepository } from '../application/ports/member-repository.ts';
import { memberId, type Member } from '../domain/member.ts';
import { workspaceId, workspaceRole } from '../domain/workspace.ts';

const columns = {
	id: member.id,
	workspaceId: member.organizationId,
	userId: member.userId,
	name: user.name,
	role: member.role
};

/** A member from Better Auth's table, whose columns are not typed with the app's ids. */
const toMember = (row: {
	id: string;
	workspaceId: string;
	userId: string;
	name: string;
	role: string;
}): Member => ({
	id: memberId(row.id),
	workspaceId: workspaceId(row.workspaceId),
	// The foreign key to the user table is the check.
	userId: row.userId as UserId,
	name: row.name,
	role: workspaceRole(row.role)
});

/** Members in Better Auth's member table. */
export function makeDrizzleMemberRepository(db: Database): MemberRepository {
	const find = async (...conditions: Parameters<typeof and>) => {
		const [row] = await db
			.select(columns)
			.from(member)
			.innerJoin(user, eq(member.userId, user.id))
			.where(and(...conditions))
			.limit(1);
		return row && toMember(row);
	};

	return {
		getInWorkspace: (workspaceId, id) =>
			find(eq(member.organizationId, workspaceId), eq(member.id, id)),

		getByUser: (workspaceId, userId) =>
			find(eq(member.organizationId, workspaceId), eq(member.userId, userId)),

		lockOwners: async (workspaceId) => {
			// Every member row, not only the owners': promoting someone changes the count too.
			const rows = await db
				.select({ role: member.role })
				.from(member)
				.where(eq(member.organizationId, workspaceId))
				.for('update');
			return rows.filter((row) => workspaceRole(row.role) === 'owner').length;
		},

		countWorkspacesOf: async (userId) => {
			const [row] = await db
				.select({ workspaces: count() })
				.from(member)
				.where(eq(member.userId, userId));
			return row?.workspaces ?? 0;
		},

		add: async (added) => {
			await db.insert(member).values({
				id: added.id,
				organizationId: added.workspaceId,
				userId: added.userId,
				role: added.role,
				createdAt: new Date()
			});
		},

		setRole: async (id, role) => {
			await db.update(member).set({ role }).where(eq(member.id, id));
		},

		remove: async (id) => {
			await db.delete(member).where(eq(member.id, id));
		}
	};
}
