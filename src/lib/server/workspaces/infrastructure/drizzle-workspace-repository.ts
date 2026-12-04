import { and, asc, eq, inArray, notExists, sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { member, organization } from '#lib/server/db/schema.ts';
import type { IdGenerator, UserId } from '#lib/server/shared/ids.ts';
import type { WorkspaceRepository } from '../application/ports/workspace-repository.ts';
import { workspaceId, type Workspace } from '../domain/workspace.ts';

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
				if (existing) return { id: workspaceId(existing.id), added: false };

				await addWithOwner(tx, userId, workspace);
				return { id: workspace.id, added: true };
			}),

		addWithOwner: (userId, workspace) =>
			db.transaction((tx) => addWithOwner(tx, userId, workspace)),

		deleteIfEmpty: async (workspaceIds) => {
			await db
				.delete(organization)
				.where(
					and(
						inArray(organization.id, [...workspaceIds]),
						notExists(
							db
								.select({ id: member.id })
								.from(member)
								.where(eq(member.organizationId, organization.id))
						)
					)
				);
		},

		isMember: async (userId, workspaceId) => {
			const [found] = await db
				.select({ id: member.id })
				.from(member)
				.where(and(eq(member.userId, userId), eq(member.organizationId, workspaceId)))
				.limit(1);
			return !!found;
		}
	};

	/** Inserts the workspace and its owner. Better Auth requires a unique slug; the id is one. */
	async function addWithOwner(tx: Database, userId: UserId, workspace: Workspace) {
		const now = new Date();
		await tx
			.insert(organization)
			.values({ id: workspace.id, name: workspace.name, slug: workspace.id, createdAt: now });
		await tx
			.insert(member)
			.values({ id: newId(), organizationId: workspace.id, userId, role: 'owner', createdAt: now });
	}
}
