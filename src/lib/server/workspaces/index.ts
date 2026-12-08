import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import { makeUnitOfWork } from '#lib/server/db/unit-of-work.ts';
import { makeEventRecorder } from '#lib/server/outbox/index.ts';
import { systemClock, type Clock } from '#lib/server/shared/clock.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeAcceptInvitation } from './application/commands/accept-invitation.ts';
import { makeAddFirstWorkspace } from './application/commands/add-first-workspace.ts';
import { makeCancelInvitation } from './application/commands/cancel-invitation.ts';
import { makeChangeMemberRole } from './application/commands/change-member-role.ts';
import { makeCreateWorkspace } from './application/commands/create-workspace.ts';
import { makeDeclineInvitation } from './application/commands/decline-invitation.ts';
import { makeDeleteAbandonedWorkspaces } from './application/commands/delete-abandoned-workspaces.ts';
import { makeEmailInvitation } from './application/commands/email-invitation.ts';
import { makeInviteMember } from './application/commands/invite-member.ts';
import { makeLeaveWorkspace } from './application/commands/leave-workspace.ts';
import { makeMarkInvitationUndeliverable } from './application/commands/mark-invitation-undeliverable.ts';
import { makeRemoveMember } from './application/commands/remove-member.ts';
import { makeSwitchWorkspace } from './application/commands/switch-workspace.ts';
import { makeTellInviterUndeliverable } from './application/commands/tell-inviter-undeliverable.ts';
import type { CurrentSession } from './application/ports/current-session.ts';
import type { InvitationMailer } from './application/ports/invitation-mailer.ts';
import { makeCurrentMembership } from './application/queries/current-membership.ts';
import { makeGetMyInvitation } from './application/queries/get-my-invitation.ts';
import { makeLeaveStatus } from './application/queries/leave-status.ts';
import { makeListMembers } from './application/queries/list-members.ts';
import { makeListMyInvitations } from './application/queries/list-my-invitations.ts';
import { makeListMyWorkspaces } from './application/queries/list-my-workspaces.ts';
import type { WorkspaceEvent } from './domain/events.ts';
import { makeDrizzleInvitationReadModel } from './infrastructure/drizzle-invitation-read-model.ts';
import { makeDrizzleInvitationRepository } from './infrastructure/drizzle-invitation-repository.ts';
import { makeDrizzleMemberReadModel } from './infrastructure/drizzle-member-read-model.ts';
import { makeDrizzleMemberRepository } from './infrastructure/drizzle-member-repository.ts';
import { makeDrizzleWorkspaceReadModel } from './infrastructure/drizzle-workspace-read-model.ts';
import { makeDrizzleWorkspaceRepository } from './infrastructure/drizzle-workspace-repository.ts';
import { makeSmtpInvitationMailer } from './infrastructure/smtp-invitation-mailer.ts';
import { makeSvelteKitCurrentSession } from './infrastructure/sveltekit-current-session.ts';

// The workspaces feature as the rest of the app sees it: workspaces, their members and
// invitations. Entry points import from this file only.

/**
 * Plugs the adapters into the use cases. `db` is the app's database or a transaction inside it.
 * Tests may also fix the clock, and replace the mailer and the session, which belong to a
 * request.
 */
export function makeWorkspaces(deps: {
	db: Database;
	newId: IdGenerator;
	now?: Clock;
	invitationMailer?: InvitationMailer;
	currentSession?: CurrentSession;
}) {
	const { db, newId } = deps;
	const now = deps.now ?? systemClock;
	const invitationMailer = deps.invitationMailer ?? makeSmtpInvitationMailer();

	const workspaceRepository = makeDrizzleWorkspaceRepository(db, newId);
	const invitationRepository = makeDrizzleInvitationRepository(db);
	const workspaceReadModel = makeDrizzleWorkspaceReadModel(db);
	const memberReadModel = makeDrizzleMemberReadModel(db);
	const invitationReadModel = makeDrizzleInvitationReadModel(db);
	const currentSession = deps.currentSession ?? makeSvelteKitCurrentSession(db);

	// For commands that write several things, or record events: each run is one transaction.
	const unitOfWork = makeUnitOfWork(db, (tx) => ({
		workspaceRepository: makeDrizzleWorkspaceRepository(tx, newId),
		invitationRepository: makeDrizzleInvitationRepository(tx),
		memberRepository: makeDrizzleMemberRepository(tx),
		events: makeEventRecorder<WorkspaceEvent>(tx, newId)
	}));

	return {
		// Workspaces
		addFirstWorkspace: makeAddFirstWorkspace({ unitOfWork, newId }),
		createWorkspace: makeCreateWorkspace({ unitOfWork, currentSession, newId }),
		switchWorkspace: makeSwitchWorkspace({ workspaceRepository, currentSession }),
		currentMembership: makeCurrentMembership({ workspaceReadModel }),
		listMyWorkspaces: makeListMyWorkspaces({ workspaceReadModel }),
		leaveStatus: makeLeaveStatus({ workspaceReadModel }),
		leaveWorkspace: makeLeaveWorkspace({ unitOfWork }),

		// Members
		listMembers: makeListMembers({ memberReadModel, invitationReadModel, now }),
		changeMemberRole: makeChangeMemberRole({ unitOfWork }),
		removeMember: makeRemoveMember({ unitOfWork }),

		// Invitations
		inviteMember: makeInviteMember({ unitOfWork, newId, now }),
		cancelInvitation: makeCancelInvitation({ unitOfWork }),
		acceptInvitation: makeAcceptInvitation({ unitOfWork, currentSession, newId, now }),
		declineInvitation: makeDeclineInvitation({ unitOfWork }),
		listMyInvitations: makeListMyInvitations({ invitationReadModel, now }),
		getMyInvitation: makeGetMyInvitation({ invitationReadModel, now }),

		// Reactions to events, listed in src/lib/server/event-handlers.ts
		emailInvitation: makeEmailInvitation({ invitationRepository, invitationMailer, now }),
		markInvitationUndeliverable: makeMarkInvitationUndeliverable({ unitOfWork }),
		tellInviterUndeliverable: makeTellInviterUndeliverable({ invitationMailer }),
		deleteAbandonedWorkspaces: makeDeleteAbandonedWorkspaces({ workspaceRepository })
	};
}

/** The workspaces feature on the app's database, for the entry points. */
export const workspaces = makeWorkspaces({ db: appDatabase, newId: newUuid });

export { usersMayCreateWorkspaces } from './domain/workspace-policy.ts';
export {
	AlreadyMemberError,
	invitationId,
	invitedRole,
	invitedRoles,
	INVITATION_LIFETIME_DAYS
} from './domain/invitation.ts';
export { memberId, role } from './domain/member.ts';
export { WORKSPACE_NAME_MAX_LENGTH, workspaceName } from './domain/workspace.ts';
export type { Workspace, WorkspaceName } from './domain/workspace.ts';
export type * from './domain/events.ts';
export type { LeaveBlocker } from './domain/member-policy.ts';
export type { Membership } from './application/ports/workspace-read-model.ts';
