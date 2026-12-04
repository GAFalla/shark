import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { AuditEntry } from '../../domain/audit-entry.ts';

// The read side: what the activity page shows.

export type AuditEntryReadModel = {
	/** The workspace's latest entries, newest first. */
	latestInWorkspace(workspaceId: WorkspaceId, limit: number): Promise<AuditEntry[]>;
};
