import { describe, expect, test, vi } from 'vitest';
import type { UserId } from '#lib/server/shared/ids.ts';
import { workspaceA } from '#lib/server/shared/testing.ts';
import { makeRecordAuditEntry } from './record-audit-entry.ts';

const id = '01a23c2d-0000-7000-8000-000000000001';

describe('recording an audit entry', () => {
	test('adds it with a new id, leaving out what the action does not have', async () => {
		const auditEntryRepository = { add: vi.fn(() => Promise.resolve()) };
		const occurredAt = new Date('2026-12-01T12:00:00Z');

		await makeRecordAuditEntry({ auditEntryRepository, newId: () => id })({
			eventId: '01a23c2d-0000-7000-8000-0000000000e1',
			occurredAt,
			workspaceId: workspaceA,
			actor: { id: 'ada' as UserId, name: 'Ada' },
			action: 'member.left',
			previousRole: 'admin'
		});

		expect(auditEntryRepository.add).toHaveBeenCalledWith({
			id,
			eventId: '01a23c2d-0000-7000-8000-0000000000e1',
			occurredAt,
			workspaceId: workspaceA,
			actor: { id: 'ada', name: 'Ada' },
			action: 'member.left',
			subject: null,
			role: null,
			previousRole: 'admin'
		});
	});
});
