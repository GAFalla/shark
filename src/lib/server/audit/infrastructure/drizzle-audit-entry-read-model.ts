import { desc, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { auditEntry } from '#lib/server/db/schema.ts';
import type { AuditEntryReadModel } from '../application/ports/audit-entry-read-model.ts';

/** The audit log on Postgres, for the activity page. */
export function makeDrizzleAuditEntryReadModel(db: Database): AuditEntryReadModel {
	return {
		latestInWorkspace: async (workspaceId, limit) => {
			const rows = await db
				.select()
				.from(auditEntry)
				.where(eq(auditEntry.workspaceId, workspaceId))
				.orderBy(desc(auditEntry.occurredAt), desc(auditEntry.id))
				.limit(limit);
			return rows.map(({ actorId, actorName, ...row }) => ({
				...row,
				actor: actorName === null ? null : { id: actorId, name: actorName }
			}));
		}
	};
}
