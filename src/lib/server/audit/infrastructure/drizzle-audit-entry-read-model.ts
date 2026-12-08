import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { auditEntry } from '#lib/server/db/schema.ts';
import { inWorkspace } from '#lib/server/db/scope.ts';
import type { AuditEntryReadModel } from '../application/ports/audit-entry-read-model.ts';
import type { AuditCursor } from '../domain/audit-entry.ts';

/** The audit log on Postgres, for the activity page. Read inside one workspace (scope.ts). */
export function makeDrizzleAuditEntryReadModel(db: Database): AuditEntryReadModel {
	/** Entries on one side of the cursor, by time and then id, as the page is ordered. */
	const beyond = (side: '<' | '>', cursor: AuditCursor) =>
		sql`(${auditEntry.occurredAt}, ${auditEntry.id}) ${sql.raw(side)} (${cursor.occurredAt.toISOString()}::timestamptz, ${cursor.id}::uuid)`;

	return {
		pageInWorkspace: async (workspaceId, { limit, before, after }) => {
			const ofWorkspace = eq(auditEntry.workspaceId, workspaceId);
			// One more than asked for shows whether there are more beyond the page.
			const rows = await inWorkspace(db, workspaceId, async (tx) =>
				after
					? (
							await tx
								.select()
								.from(auditEntry)
								.where(and(ofWorkspace, beyond('>', after)))
								.orderBy(asc(auditEntry.occurredAt), asc(auditEntry.id))
								.limit(limit + 1)
						).reverse()
					: await tx
							.select()
							.from(auditEntry)
							.where(before ? and(ofWorkspace, beyond('<', before)) : ofWorkspace)
							.orderBy(desc(auditEntry.occurredAt), desc(auditEntry.id))
							.limit(limit + 1)
			);

			const more = rows.length > limit;
			// Going newer, the extra row is the newest, at the start; going older, at the end.
			const page = more ? (after ? rows.slice(1) : rows.slice(0, limit)) : rows;
			return {
				more,
				entries: page.map(({ actorId, actorName, ...row }) => ({
					...row,
					actor: actorName === null ? null : { id: actorId, name: actorName }
				}))
			};
		}
	};
}
