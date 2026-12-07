import type { Actor } from '#lib/server/shared/actor.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import { AUDIT_LOG_PAGE_SIZE, readCursor, writeCursor } from '../../domain/audit-entry.ts';
import type { AuditEntryReadModel } from '../ports/audit-entry-read-model.ts';

/**
 * A page of what happened in the actor's workspace, newest first, if their role may see it: the
 * latest, or those older than `before` or newer than `after` (cursors from an earlier page).
 * `older` and `newer` are the cursors for the pages either side, or null at either end.
 */
export function makeListAuditLog({
	auditEntryReadModel,
	pageSize = AUDIT_LOG_PAGE_SIZE
}: {
	auditEntryReadModel: Pick<AuditEntryReadModel, 'pageInWorkspace'>;
	/** Tests pass a small one. */
	pageSize?: number;
}) {
	return async (actor: Actor, input: { before?: string; after?: string } = {}) => {
		demand(actor, 'audit', 'read');
		const before = input.before ? readCursor(input.before) : undefined;
		const after = !before && input.after ? readCursor(input.after) : undefined;

		const { entries, more } = await auditEntryReadModel.pageInWorkspace(actor.workspace.id, {
			limit: pageSize,
			before,
			after
		});
		const first = entries.at(0);
		const last = entries.at(-1);
		// Paging back towards the latest, there are newer entries only if the read model says so;
		// paging into the past, the page just left is newer.
		const hasNewer = after ? more : !!before;
		const hasOlder = after ? true : more;

		return {
			entries: entries.map(
				({ id, occurredAt, actor: by, action, subject, role, previousRole }) => ({
					id,
					occurredAt,
					actorName: by?.name ?? null,
					action,
					subject,
					role,
					previousRole
				})
			),
			newer: hasNewer && first ? writeCursor(first) : null,
			older: hasOlder && last ? writeCursor(last) : null
		};
	};
}
