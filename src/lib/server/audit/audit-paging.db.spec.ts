import { describe, expect, test } from 'vitest';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeListAuditLog } from './application/queries/list-audit-log.ts';
import { auditEntryId } from './domain/audit-entry.ts';
import { makeDrizzleAuditEntryReadModel } from './infrastructure/drizzle-audit-entry-read-model.ts';
import { makeDrizzleAuditEntryRepository } from './infrastructure/drizzle-audit-entry-repository.ts';

// Paging through the log on Postgres, two entries a page.

describe('paging through the audit log', () => {
	test('goes older and back newer, keeping entries made at the same moment apart', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const repository = makeDrizzleAuditEntryRepository(tx);
			const list = makeListAuditLog({
				auditEntryReadModel: makeDrizzleAuditEntryReadModel(tx),
				pageSize: 2
			});

			// Five entries, a minute apart, except the middle two, which share a moment.
			const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 12, minute));
			for (const [subject, minute] of [
				['one', 1],
				['two', 2],
				['three', 3],
				['four', 3],
				['five', 5]
			] as const) {
				await repository.add({
					id: auditEntryId(newUuid()),
					workspaceId: ada.workspace.id,
					eventId: newUuid(),
					occurredAt: at(minute),
					actor: { id: ada.id, name: 'Ada' },
					action: 'invitation.sent',
					subject,
					role: 'member',
					previousRole: null
				});
			}
			const subjects = (page: { entries: { subject: string | null }[] }) =>
				page.entries.map((entry) => entry.subject);

			const first = await list(ada);
			expect(subjects(first)).toEqual(['five', 'four']);
			expect(first.newer).toBeNull();

			const second = await list(ada, { before: first.older! });
			expect(subjects(second)).toEqual(['three', 'two']);

			const third = await list(ada, { before: second.older! });
			expect(subjects(third)).toEqual(['one']);
			expect(third.older).toBeNull();

			// And back towards the latest.
			const backToSecond = await list(ada, { after: third.newer! });
			expect(subjects(backToSecond)).toEqual(['three', 'two']);
			const backToFirst = await list(ada, { after: backToSecond.newer! });
			expect(subjects(backToFirst)).toEqual(['five', 'four']);
			expect(backToFirst.newer).toBeNull();
			expect(backToFirst.older).not.toBeNull();

			// Another workspace's log is empty, whatever the cursor.
			const cid = await addTestActor(tx, 'Cid');
			expect((await list(cid, { before: first.older! })).entries).toEqual([]);
		}));

	test('refuses a cursor it did not write', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const list = makeListAuditLog({ auditEntryReadModel: makeDrizzleAuditEntryReadModel(tx) });
			await expect(list(ada, { before: 'yesterday' })).rejects.toBeInstanceOf(ValidationError);
			await expect(
				list(ada, { before: `${new Date().toISOString()}_not-an-id` })
			).rejects.toBeInstanceOf(ValidationError);
		}));
});
