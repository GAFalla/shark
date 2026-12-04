import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from '#lib/server/db/index.ts';
import { invitation, organization, user } from '#lib/server/db/schema.ts';
import type { InvitationReadModel } from '../application/ports/invitation-read-model.ts';
import { invitationColumns, toInvitation } from './invitation-rows.ts';

/** Invitations with their workspace's and inviter's names, from Better Auth's tables. */
export function makeDrizzleInvitationReadModel(db: Database): InvitationReadModel {
	const inviter = alias(user, 'inviter');

	const withNames = () =>
		db
			.select({
				...invitationColumns,
				workspaceName: organization.name,
				inviterName: inviter.name
			})
			.from(invitation)
			.innerJoin(organization, eq(invitation.organizationId, organization.id))
			.innerJoin(inviter, eq(invitation.inviterId, inviter.id))
			.orderBy(desc(invitation.createdAt))
			.$dynamic();

	const open = (now: Date) => and(eq(invitation.status, 'pending'), gt(invitation.expiresAt, now));

	const toView = ({
		workspaceName,
		inviterName,
		...row
	}: Awaited<ReturnType<typeof withNames>>[number]) => ({
		...toInvitation(row),
		workspaceName,
		inviterName
	});

	return {
		openInWorkspace: async (workspaceId, now) =>
			(await withNames().where(and(eq(invitation.organizationId, workspaceId), open(now)))).map(
				toView
			),

		openTo: async (email, now) =>
			(
				await withNames().where(
					and(eq(sql`lower(${invitation.email})`, email.trim().toLowerCase()), open(now))
				)
			).map(toView),

		get: async (id) => {
			const [row] = await withNames().where(eq(invitation.id, id)).limit(1);
			return row && toView(row);
		}
	};
}
