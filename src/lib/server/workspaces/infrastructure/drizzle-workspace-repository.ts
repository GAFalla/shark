import { asc, eq, sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { member, organization } from '#lib/server/db/schema.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import type { WorkspaceRepository } from '../application/ports/workspace-repository.ts';
import { workspaceId } from '../domain/workspace.ts';

/**
 * Workspaces on Better Auth's organization and member tables. Written here rather than through
 * Better Auth's API so the check and the insert share one transaction.
 */
export function makeDrizzleWorkspaceRepository(
	db: Database,
	newId: IdGenerator
): WorkspaceRepository {
	return {
		addFirstFor: (userId, workspace) =>
			db.transaction(async (tx) => {
				// One request per user at a time gets past here, so two first requests cannot both
				// add a workspace. The lock ends with the transaction.
				await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);

				const [existing] = await tx
					.select({ id: member.organizationId })
					.from(member)
					.where(eq(member.userId, userId))
					.orderBy(asc(member.createdAt))
					.limit(1);
				if (existing) return workspaceId(existing.id);

				const now = new Date();
				// Better Auth requires a unique slug; the id is one.
				await tx
					.insert(organization)
					.values({ id: workspace.id, name: workspace.name, slug: workspace.id, createdAt: now });
				await tx.insert(member).values({
					id: newId(),
					organizationId: workspace.id,
					userId,
					role: 'owner',
					createdAt: now
				});
				return workspace.id;
			})
	};
}
