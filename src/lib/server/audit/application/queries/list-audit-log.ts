import type { Actor } from '#lib/server/shared/actor.ts';
import { readPage, type PageInput } from '#lib/server/shared/paging.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import { readCursor, writeCursor } from '../../domain/audit-entry.ts';
import type { AuditEntryReadModel } from '../ports/audit-entry-read-model.ts';

/** A page of what happened in the actor's workspace, newest first, if their role may see it. */
export function makeListAuditLog({
	auditEntryReadModel,
	pageSize
}: {
	auditEntryReadModel: Pick<AuditEntryReadModel, 'pageInWorkspace'>;
	/** Tests pass a small one. */
	pageSize?: number;
}) {
	return async (actor: Actor, input: PageInput = {}) => {
		demand(actor, 'audit', 'read');
		const { rows, newer, older } = await readPage(input, {
			read: readCursor,
			load: (page) => auditEntryReadModel.pageInWorkspace(actor.workspace.id, page),
			write: writeCursor,
			limit: pageSize
		});
		return {
			entries: rows.map(({ id, occurredAt, actor: by, action, subject, role, previousRole }) => ({
				id,
				occurredAt,
				actorName: by?.name ?? null,
				action,
				subject,
				role,
				previousRole
			})),
			newer,
			older
		};
	};
}
