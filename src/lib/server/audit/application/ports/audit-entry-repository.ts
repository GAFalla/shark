import type { AuditEntry } from '../../domain/audit-entry.ts';

// The write side: what commands need to add to the log. Entries are never changed or removed;
// they go when their workspace does.

export type AuditEntryRepository = {
	/**
	 * Adds the entry, unless one was already made from the same event in the same workspace, or
	 * its workspace has been deleted since.
	 */
	add(entry: AuditEntry): Promise<void>;
};
