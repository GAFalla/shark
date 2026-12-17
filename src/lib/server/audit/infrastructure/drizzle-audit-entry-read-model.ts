import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { slicePage } from '#lib/server/db/paging.ts';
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
		pageInWorkspace: async (workspaceId, page) => {
			const { rows, more } = await inWorkspace(db, workspaceId, (tx) =>
				slicePage(page, (order, limit) =>
					tx
						.select()
						.from(auditEntry)
						.where(
							and(
								eq(auditEntry.workspaceId, workspaceId),
								page.before && beyond('<', page.before),
								page.after && beyond('>', page.after)
							)
						)
						.orderBy(order(auditEntry.occurredAt), order(auditEntry.id))
						.limit(limit)
				)
			);
			return {
				more,
				rows: rows.map(({ actorId, actorName, ...row }) => ({
					...row,
					actor: actorName === null ? null : { id: actorId, name: actorName }
				}))
			};
		}
	};
}
