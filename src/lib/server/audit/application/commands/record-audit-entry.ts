import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { auditEntryId, type AuditEntry } from '../../domain/audit-entry.ts';
import type { AuditEntryRepository } from '../ports/audit-entry-repository.ts';

/** What an entry says, as src/lib/server/event-handlers.ts makes it from an event. */
export type AuditEntryInput = Omit<AuditEntry, 'id' | 'subject' | 'role' | 'previousRole'> &
	Partial<Pick<AuditEntry, 'subject' | 'role' | 'previousRole'>>;

/**
 * Reacts to an event by adding it to its workspace's audit log. It takes the entry, not an
 * actor: nobody is waiting on it, and the outbox runs it again if it fails. Running it twice for
 * one event adds one entry.
 */
export function makeRecordAuditEntry({
	auditEntryRepository,
	newId
}: {
	auditEntryRepository: Pick<AuditEntryRepository, 'add'>;
	newId: IdGenerator;
}) {
	return async (input: AuditEntryInput) => {
		await auditEntryRepository.add({
			subject: null,
			role: null,
			previousRole: null,
			...input,
			id: auditEntryId(newId())
		});
	};
}
