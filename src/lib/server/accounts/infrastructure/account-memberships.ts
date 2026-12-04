import { asc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from '#lib/server/db/index.ts';
import { member, organization } from '#lib/server/db/schema.ts';
import { workspaceRole } from '#lib/server/shared/actor.ts';
import { workspaceId, type UserId } from '#lib/server/shared/ids.ts';
import type { AccountMembership } from '../domain/account.ts';

/**
 * The workspaces a user belongs to, with their owners and members counted, from Better Auth's
 * tables. Shared by the repository and the read model.
 */
export async function membershipsOf(db: Database, userId: UserId): Promise<AccountMembership[]> {
	const mine = alias(member, 'mine');
	// Better Auth allows a comma-separated list of roles; owner is one of them or not.
	const isOwner = sql`'owner' = any(string_to_array(replace(${member.role}, ' ', ''), ','))`;

	const rows = await db
		.select({
			workspaceId: organization.id,
			workspaceName: organization.name,
			role: mine.role,
			owners: sql<number>`(select count(*)::int from ${member} where ${member.organizationId} = ${organization.id} and ${isOwner})`,
			members: sql<number>`(select count(*)::int from ${member} where ${member.organizationId} = ${organization.id})`
		})
		.from(mine)
		.innerJoin(organization, eq(mine.organizationId, organization.id))
		.where(eq(mine.userId, userId))
		.orderBy(asc(organization.name));

	return rows.map((row) => ({
		...row,
		workspaceId: workspaceId(row.workspaceId),
		role: workspaceRole(row.role)
	}));
}
