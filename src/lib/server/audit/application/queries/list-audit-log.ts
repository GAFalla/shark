import type { Actor } from '#lib/server/shared/actor.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import { AUDIT_LOG_PAGE_SIZE } from '../../domain/audit-entry.ts';
import type { AuditEntryReadModel } from '../ports/audit-entry-read-model.ts';

/** The latest of what happened in the actor's workspace, newest first, if their role may see it. */
export function makeListAuditLog({
	auditEntryReadModel
}: {
	auditEntryReadModel: Pick<AuditEntryReadModel, 'latestInWorkspace'>;
}) {
	return async (actor: Actor) => {
		demand(actor, 'audit', 'read');
		const entries = await auditEntryReadModel.latestInWorkspace(
			actor.workspace.id,
			AUDIT_LOG_PAGE_SIZE
		);
		return entries.map(({ id, occurredAt, actor: by, action, subject, role, previousRole }) => ({
			id,
			occurredAt,
			actorName: by?.name ?? null,
			action,
			subject,
			role,
			previousRole
		}));
	};
}
