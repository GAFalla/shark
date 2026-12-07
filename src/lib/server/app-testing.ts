import { vi } from 'vitest';
import { makeAccounts } from '#lib/server/accounts/index.ts';
import { makeAudit } from '#lib/server/audit/index.ts';
import type { Database } from '#lib/server/db/index.ts';
import { makeEventHandlers } from '#lib/server/event-handlers.ts';
import { makeOutboxWorker } from '#lib/server/outbox/index.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeWorkspaces } from '#lib/server/workspaces/index.ts';

// For `*.db.spec.ts` tests that follow a change through the outbox to what reacts to it: the
// features wired as the app wires them, on a transaction that is rolled back, with the real
// handler list. The mailer, the session and Better Auth's sign-in details, which belong to the
// outside world and to a request, are fakes: every password is right unless `wrongPassword`.

const silent = { warn: () => {}, error: () => {} };

export function makeTestApp(
	tx: Database,
	options: { failEmailsWith?: Error; now?: Clock; wrongPassword?: boolean } = {}
) {
	const invitationMailer = {
		sendInvitation: vi.fn(() =>
			options.failEmailsWith ? Promise.reject(options.failEmailsWith) : Promise.resolve()
		),
		sendUndeliverableNotice: vi.fn(() => Promise.resolve())
	};
	const currentSession = { setActiveWorkspace: vi.fn(() => Promise.resolve()) };
	const workspaces = makeWorkspaces({
		db: tx,
		newId: newUuid,
		now: options.now,
		invitationMailer,
		currentSession
	});
	const audit = makeAudit({ db: tx, newId: newUuid });
	const credentials = {
		checkPassword: vi.fn(() => Promise.resolve(!options.wrongPassword)),
		changePassword: vi.fn(() => Promise.resolve(!options.wrongPassword)),
		requestEmailChange: vi.fn(() => Promise.resolve()),
		signOut: vi.fn(() => Promise.resolve())
	};
	const accountMailer = { sendPasswordChanged: vi.fn(() => Promise.resolve()) };
	const accounts = makeAccounts({
		db: tx,
		newId: newUuid,
		now: options.now,
		credentials,
		accountMailer
	});

	const outbox = makeOutboxWorker({
		db: tx,
		handlers: makeEventHandlers({ workspaces, audit, accounts }),
		newId: newUuid,
		log: silent
	});

	return {
		workspaces,
		audit,
		accounts,
		credentials,
		accountMailer,
		invitationMailer,
		currentSession,
		/** Runs the outbox until it has nothing left that is due, as the worker would after commit. */
		deliver: async () => {
			while ((await outbox.runOnce()) > 0);
		}
	};
}
