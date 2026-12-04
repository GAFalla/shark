import { eq, sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { auditEntry, organization, user } from '#lib/server/db/schema.ts';
import type { AuditEntryRepository } from '../application/ports/audit-entry-repository.ts';

/** The audit log on Postgres. */
export function makeDrizzleAuditEntryRepository(db: Database): AuditEntryRepository {
	return {
		add: async (entry) => {
			// Entries are written after the change, so the workspace may be gone by now. Then there
			// is no log left to add to.
			const [workspace] = await db
				.select({ id: organization.id })
				.from(organization)
				.where(eq(organization.id, entry.workspaceId));
			if (!workspace) return;

			await db
				.insert(auditEntry)
				.values({
					id: entry.id,
					workspaceId: entry.workspaceId,
					eventId: entry.eventId,
					occurredAt: entry.occurredAt,
					// Linked only while the account exists; the name stays either way.
					actorId: entry.actor?.id
						? sql`(select ${user.id} from ${user} where ${user.id} = ${entry.actor.id})`
						: null,
					actorName: entry.actor?.name ?? null,
					action: entry.action,
					subject: entry.subject,
					role: entry.role,
					previousRole: entry.previousRole
				})
				// The outbox may run a handler twice; the event id keeps it to one entry per workspace.
				.onConflictDoNothing({ target: [auditEntry.eventId, auditEntry.workspaceId] });
		}
	};
}
