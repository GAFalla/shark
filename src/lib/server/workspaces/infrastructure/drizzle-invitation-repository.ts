import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { invitation, member, user } from '#lib/server/db/schema.ts';
import type { InvitationRepository } from '../application/ports/invitation-repository.ts';
import { invitationColumns as columns, toInvitation } from './invitation-rows.ts';

/** Invitations in Better Auth's invitation table. */
export function makeDrizzleInvitationRepository(db: Database): InvitationRepository {
	const find = async (...conditions: Parameters<typeof and>) => {
		const [row] = await db
			.select(columns)
			.from(invitation)
			.where(and(...conditions))
			.orderBy(desc(invitation.createdAt))
			.limit(1);
		return row && toInvitation(row);
	};

	return {
		get: (id) => find(eq(invitation.id, id)),

		getInWorkspace: (workspaceId, id) =>
			find(eq(invitation.organizationId, workspaceId), eq(invitation.id, id)),

		pendingTo: (workspaceId, email) =>
			find(
				eq(invitation.organizationId, workspaceId),
				eq(sql`lower(${invitation.email})`, email),
				eq(invitation.status, 'pending')
			),

		isMemberAddress: async (workspaceId, email) => {
			const [found] = await db
				.select({ id: member.id })
				.from(member)
				.innerJoin(user, eq(member.userId, user.id))
				.where(and(eq(member.organizationId, workspaceId), eq(sql`lower(${user.email})`, email)))
				.limit(1);
			return !!found;
		},

		add: async (added) => {
			await db.insert(invitation).values({
				id: added.id,
				organizationId: added.workspaceId,
				email: added.email,
				role: added.role,
				status: added.status,
				expiresAt: added.expiresAt,
				inviterId: added.inviterId
			});
		},

		renew: async (id, { role, expiresAt, inviterId }) => {
			await db
				.update(invitation)
				.set({ role, expiresAt, inviterId, undeliverableAt: null })
				.where(eq(invitation.id, id));
		},

		close: async (id, status) => {
			const closed = await db
				.update(invitation)
				.set({ status })
				.where(and(eq(invitation.id, id), eq(invitation.status, 'pending')))
				.returning({ id: invitation.id });
			return closed.length > 0;
		},

		markUndeliverable: async (id) => {
			await db.update(invitation).set({ undeliverableAt: new Date() }).where(eq(invitation.id, id));
		}
	};
}
