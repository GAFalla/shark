import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { isUuid, type UserId, type WorkspaceId } from '#lib/server/shared/ids.ts';

// The audit log: what happened in a workspace, who did it and when. Each entry is made from an
// event another feature recorded (see src/lib/server/event-handlers.ts), and is never changed.
// Names are kept as they were at the time, so an entry still reads right after someone renames
// themselves or deletes their account.

export type AuditEntryId = Brand<string, 'AuditEntryId'>;

/** Checks that a value is an audit entry id. */
export function auditEntryId(value: string): AuditEntryId {
	if (!isUuid(value)) throw new ValidationError('An audit entry id must be a UUID');
	return value as AuditEntryId;
}

/** Everything the log records. A new kind of entry is added here and given words on the page. */
export const auditActions = [
	'workspace.created',
	'invitation.sent',
	'invitation.canceled',
	'invitation.accepted',
	'invitation.declined',
	'invitation.undeliverable',
	'member.joined',
	'member.role_changed',
	'member.removed',
	'member.left',
	'member.account_deleted'
] as const;

export type AuditAction = (typeof auditActions)[number];

/** Who did it: a person, whose account may since have been deleted (`id` null). */
export type AuditActor = { readonly id: UserId | null; readonly name: string };

export type AuditEntry = {
	readonly id: AuditEntryId;
	readonly workspaceId: WorkspaceId;
	/** The event it was made from. One event makes at most one entry in each workspace. */
	readonly eventId: string;
	readonly occurredAt: Date;
	/** `null` when the app itself did it, such as an email it could not deliver. */
	readonly actor: AuditActor | null;
	readonly action: AuditAction;
	/** Who or what it was done to: a person's name, an email address or a workspace's name. */
	readonly subject: string | null;
	/** The role given, if the action gave one. */
	readonly role: WorkspaceRole | null;
	/** The role it replaced, for a change of role. */
	readonly previousRole: WorkspaceRole | null;
};

/** How many entries the activity page shows. Entries are kept as long as their workspace. */
export const AUDIT_LOG_PAGE_SIZE = 100;
