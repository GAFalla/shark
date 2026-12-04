import {
	DELIVERY_GAVE_UP,
	type DeliveryGaveUp,
	type EventHandlers
} from '#lib/server/outbox/index.ts';
import { workspaces, type WorkspaceEvent } from '#lib/server/workspaces/index.ts';

// Who reacts to what. Every event a feature records is listed here with its handlers, by name.
// The outbox (src/lib/server/outbox/) calls each handler once the event's transaction has
// committed, retrying it on its own if it fails. A handler is an entry point: it calls one use
// case from a feature's index.ts.
//
// The names are stored with each delivery. Renaming a handler strands the deliveries still
// waiting under its old name, so rename only when none are.

/** Every domain event: add each feature's union here. */
export type RecordedEvent = WorkspaceEvent;

/** Every event the outbox delivers: the domain events and its own. */
export type AppEvent = RecordedEvent | DeliveryGaveUp<RecordedEvent>;

const EMAIL_INVITATION = 'workspaces.email-invitation';

export const eventHandlers: EventHandlers<AppEvent> = {
	'workspaces.invitation_sent': {
		[EMAIL_INVITATION]: (event) => workspaces.emailInvitation(event)
	},
	'workspaces.invitation_undeliverable': {
		'workspaces.tell-inviter': (event) => workspaces.tellInviterUndeliverable(event)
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
