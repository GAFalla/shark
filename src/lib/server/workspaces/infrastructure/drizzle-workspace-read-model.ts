import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { member, organization } from '#lib/server/db/schema.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import type { WorkspaceReadModel } from '../application/ports/workspace-read-model.ts';
import { workspaceId, workspaceRole } from '../domain/workspace.ts';

/** Memberships from Better Auth's organization and member tables. */
export function makeDrizzleWorkspaceReadModel(db: Database): WorkspaceReadModel {
	const memberships = (userId: UserId) =>
		db
			.select({ id: organization.id, name: organization.name, role: member.role })
			.from(member)
			.innerJoin(organization, eq(member.organizationId, organization.id))
			.where(eq(member.userId, userId))
			.orderBy(asc(member.createdAt))
			.$dynamic();

	// The generated tables are not typed with the app's ids, so the domain checks them here.
	const toMembership = (row?: { id: string; name: string; role: string }) =>
		row && {
			workspace: { id: workspaceId(row.id), name: row.name },
			role: workspaceRole(row.role)
		};

	return {
		membership: async (userId, id) => {
			const [row] = await memberships(userId)
				.where(and(eq(member.userId, userId), eq(member.organizationId, id)))
				.limit(1);
			return toMembership(row);
		},

		firstMembership: async (userId) => toMembership((await memberships(userId).limit(1))[0]),

		listFor: async (userId) => {
			const rows = await db
				.select({ id: organization.id, name: organization.name, role: member.role })
				.from(member)
				.innerJoin(organization, eq(member.organizationId, organization.id))
				.where(eq(member.userId, userId))
				.orderBy(asc(organization.name));
			return rows.map((row) => toMembership(row)!);
		},

		ownerCount: async (id) => {
			const rows = await db
				.select({ role: member.role })
				.from(member)
				.where(eq(member.organizationId, id));
			return rows.filter((row) => workspaceRole(row.role) === 'owner').length;
		}
	};
}
