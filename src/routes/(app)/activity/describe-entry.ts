import { m } from '#lib/paraglide/messages.js';
import { roleName } from '#lib/roles.ts';
import type { getActivity } from './activity.remote.ts';

type Entry = Awaited<ReturnType<typeof getActivity>>['entries'][number];

/** An audit log entry as a sentence, such as "Ada invited sam@example.com with the role Admin". */
export function describeEntry(entry: Entry): string {
	const actor = entry.actorName ?? '';
	const subject = entry.subject ?? '';
	const role = entry.role ? roleName(entry.role) : '';
	const previous = entry.previousRole ? roleName(entry.previousRole) : '';

	switch (entry.action) {
		case 'workspace.created':
			return m.audit_workspace_created({ actor, subject });
		case 'invitation.sent':
			return m.audit_invitation_sent({ actor, subject, role });
		case 'invitation.canceled':
			return m.audit_invitation_canceled({ actor, subject });
		case 'invitation.accepted':
			return m.audit_invitation_accepted({ actor });
		case 'invitation.declined':
			return m.audit_invitation_declined({ actor });
		case 'invitation.undeliverable':
			return m.audit_invitation_undeliverable({ subject });
		case 'member.joined':
			return m.audit_member_joined({ actor, role });
		case 'member.role_changed':
			return m.audit_member_role_changed({ actor, subject, previous, role });
		case 'member.removed':
			return m.audit_member_removed({ actor, subject });
		case 'member.left':
			return m.audit_member_left({ actor });
		case 'member.account_deleted':
			return m.audit_member_account_deleted({ actor });
	}
}
