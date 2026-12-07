import { accounts, type AccountEvent } from '#lib/server/accounts/index.ts';
import { audit, type AuditEntryInput } from '#lib/server/audit/index.ts';
import {
	DELIVERY_GAVE_UP,
	type DeliveryGaveUp,
	type EventContext,
	type EventHandlers
} from '#lib/server/outbox/index.ts';
import { workspaces, type WorkspaceEvent } from '#lib/server/workspaces/index.ts';

// Who reacts to what. Every event a feature records is listed here with its handlers, by name.
// The outbox (src/lib/server/outbox/) calls each handler once the event's transaction has
// committed, retrying it on its own if it fails. A handler is an entry point: it calls one use
// case from a feature's index.ts.
//
// This is also where features meet without knowing each other: the workspaces feature records
// what happened, and the audit log is told about it here, in its own terms.
//
// The names are stored with each delivery. Renaming a handler strands the deliveries still
// waiting under its old name, so rename only when none are.

/** Every domain event: add each feature's union here. */
export type RecordedEvent = WorkspaceEvent | AccountEvent;

/** Every event the outbox delivers: the domain events and its own. */
export type AppEvent = RecordedEvent | DeliveryGaveUp<RecordedEvent>;

type Of<Type extends RecordedEvent['type']> = Extract<RecordedEvent, { type: Type }>;

const EMAIL_INVITATION = 'workspaces.email-invitation';

/** The features the handlers call. Tests pass them built on a transaction. */
type Features = {
	workspaces: Pick<
		typeof workspaces,
		| 'emailInvitation'
		| 'tellInviterUndeliverable'
		| 'markInvitationUndeliverable'
		| 'deleteAbandonedWorkspaces'
	>;
	audit: Pick<typeof audit, 'recordAuditEntry'>;
	accounts: Pick<typeof accounts, 'emailPasswordChanged'>;
};

/** The handler list, calling these features. */
export function makeEventHandlers({
	workspaces,
	audit,
	accounts
}: Features): EventHandlers<AppEvent> {
	/** A handler that adds the event to its workspace's audit log, in the words `entry` gives. */
	function auditLog<Event extends RecordedEvent>(
		entry: (event: Event) => Omit<AuditEntryInput, 'eventId' | 'occurredAt'>
	) {
		return {
			'audit.record': (event: Event, { eventId, occurredAt }: EventContext) =>
				audit.recordAuditEntry({ eventId, occurredAt, ...entry(event) })
		};
	}

	return {
		'workspaces.workspace_created': auditLog<Of<'workspaces.workspace_created'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: 'workspace.created',
			subject: event.workspaceName
		})),
		'workspaces.invitation_sent': {
			[EMAIL_INVITATION]: (event) => workspaces.emailInvitation(event),
			...auditLog<Of<'workspaces.invitation_sent'>>((event) => ({
				workspaceId: event.workspaceId,
				actor: { id: event.inviter.id, name: event.inviter.name },
				action: 'invitation.sent',
				subject: event.email,
				role: event.role
			}))
		},
		'workspaces.invitation_undeliverable': {
			'workspaces.tell-inviter': (event) => workspaces.tellInviterUndeliverable(event),
			...auditLog<Of<'workspaces.invitation_undeliverable'>>((event) => ({
				workspaceId: event.workspaceId,
				actor: null,
				action: 'invitation.undeliverable',
				subject: event.email
			}))
		},
		'workspaces.invitation_canceled': auditLog<Of<'workspaces.invitation_canceled'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: 'invitation.canceled',
			subject: event.email
		})),
		'workspaces.invitation_accepted': auditLog<Of<'workspaces.invitation_accepted'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: event.joined ? 'member.joined' : 'invitation.accepted',
			role: event.role
		})),
		'workspaces.invitation_declined': auditLog<Of<'workspaces.invitation_declined'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: 'invitation.declined'
		})),
		'workspaces.member_role_changed': auditLog<Of<'workspaces.member_role_changed'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: 'member.role_changed',
			subject: event.member.name,
			role: event.to,
			previousRole: event.from
		})),
		'workspaces.member_removed': auditLog<Of<'workspaces.member_removed'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: 'member.removed',
			subject: event.member.name,
			previousRole: event.role
		})),
		'workspaces.member_left': auditLog<Of<'workspaces.member_left'>>((event) => ({
			workspaceId: event.workspaceId,
			actor: event.actor,
			action: 'member.left',
			previousRole: event.role
		})),
		'accounts.password_changed': {
			'accounts.email-password-changed': (event) => accounts.emailPasswordChanged(event)
		},
		'accounts.account_deleted': {
			// Workspaces with nobody else in them go with the account.
			'workspaces.delete-abandoned': (event) =>
				workspaces.deleteAbandonedWorkspaces({
					workspaceIds: event.memberships
						.filter((membership) => membership.abandoned)
						.map((membership) => membership.workspaceId)
				}),
			// The others' activity says they left, in each workspace.
			'audit.record': async (event, { eventId, occurredAt }) => {
				for (const membership of event.memberships.filter((each) => !each.abandoned)) {
					await audit.recordAuditEntry({
						eventId,
						occurredAt,
						workspaceId: membership.workspaceId,
						actor: event.actor,
						action: 'member.account_deleted',
						previousRole: membership.role
					});
				}
			}
		},
		[DELIVERY_GAVE_UP]: {
			// An invitation email that will not arrive matters to the business: mark the invitation
			// and tell the inviter.
			'workspaces.mark-invitation-undeliverable': async ({ handler, event }) => {
				if (handler === EMAIL_INVITATION && event.type === 'workspaces.invitation_sent') {
					await workspaces.markInvitationUndeliverable(event);
				}
			}
		}
	};
}

/** The handler list on the app's own features, which the outbox runs. */
export const eventHandlers = makeEventHandlers({ workspaces, audit, accounts });
