import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { AuditCursor, AuditEntry } from '../../domain/audit-entry.ts';

// The read side: what the activity page shows.

export type AuditEntryReadModel = {
	/**
	 * Up to `limit` of the workspace's entries, newest first: the latest, those just older than
	 * `before`, or those just newer than `after`. `more` says whether there are others past the
	 * far end of the page in the same direction.
	 */
	pageInWorkspace(
		workspaceId: WorkspaceId,
		page: { limit: number; before?: AuditCursor; after?: AuditCursor }
	): Promise<{ entries: AuditEntry[]; more: boolean }>;
};
