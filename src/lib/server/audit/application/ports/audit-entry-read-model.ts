import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { PageRequest, PageSlice } from '#lib/server/shared/paging.ts';
import type { AuditCursor, AuditEntry } from '../../domain/audit-entry.ts';

// The read side: what the activity page shows.

export type AuditEntryReadModel = {
	/** A page of the workspace's entries, newest first. */
	pageInWorkspace(
		workspaceId: WorkspaceId,
		page: PageRequest<AuditCursor>
	): Promise<PageSlice<AuditEntry>>;
};
