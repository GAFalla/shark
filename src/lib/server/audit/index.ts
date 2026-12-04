import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeRecordAuditEntry } from './application/commands/record-audit-entry.ts';
import { makeListAuditLog } from './application/queries/list-audit-log.ts';
import { makeDrizzleAuditEntryReadModel } from './infrastructure/drizzle-audit-entry-read-model.ts';
import { makeDrizzleAuditEntryRepository } from './infrastructure/drizzle-audit-entry-repository.ts';

// The audit log as the rest of the app sees it: what happened in each workspace. Entries are
// made from other features' events by src/lib/server/event-handlers.ts. Entry points import
// from this file only.

/** Plugs the adapters into the use cases. `db` is the app's database or a transaction inside it. */
export function makeAudit(deps: { db: Database; newId: IdGenerator }) {
	const auditEntryRepository = makeDrizzleAuditEntryRepository(deps.db);
	const auditEntryReadModel = makeDrizzleAuditEntryReadModel(deps.db);

	return {
		recordAuditEntry: makeRecordAuditEntry({ auditEntryRepository, newId: deps.newId }),
		listAuditLog: makeListAuditLog({ auditEntryReadModel })
	};
}

/** The audit log on the app's database, for the entry points. */
export const audit = makeAudit({ db: appDatabase, newId: newUuid });

export type { AuditAction, AuditEntry, AuditEntryId } from './domain/audit-entry.ts';
export type { AuditEntryInput } from './application/commands/record-audit-entry.ts';
