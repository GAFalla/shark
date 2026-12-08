import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import { makeUnitOfWork } from '#lib/server/db/unit-of-work.ts';
import { makeEventRecorder } from '#lib/server/outbox/index.ts';
import { systemClock, type Clock } from '#lib/server/shared/clock.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeChangePassword } from './application/commands/change-password.ts';
import { makeDeleteAccount } from './application/commands/delete-account.ts';
import { makeEmailPasswordChanged } from './application/commands/email-password-changed.ts';
import { makeRenameAccount } from './application/commands/rename-account.ts';
import { makeRequestEmailChange } from './application/commands/request-email-change.ts';
import type { AccountMailer } from './application/ports/account-mailer.ts';
import type { Credentials } from './application/ports/credentials.ts';
import { makeGetAccount } from './application/queries/get-account.ts';
import type { AccountEvent } from './domain/events.ts';
import { makeBetterAuthCredentials } from './infrastructure/better-auth-credentials.ts';
import { makeDrizzleAccountReadModel } from './infrastructure/drizzle-account-read-model.ts';
import { makeDrizzleAccountRepository } from './infrastructure/drizzle-account-repository.ts';
import { makeSmtpAccountMailer } from './infrastructure/smtp-account-mailer.ts';

// The accounts feature as the rest of the app sees it: a person's name, sign-in details, and
// deleting their account. Entry points import from this file only.

/**
 * Plugs the adapters into the use cases. `db` is the app's database or a transaction inside it.
 * Tests may fix the clock, and replace the credentials, which belong to a request, and the
 * mailer.
 */
export function makeAccounts(deps: {
	db: Database;
	newId: IdGenerator;
	now?: Clock;
	credentials?: Credentials;
	accountMailer?: AccountMailer;
}) {
	const { db, newId } = deps;
	const now = deps.now ?? systemClock;
	const credentials = deps.credentials ?? makeBetterAuthCredentials();
	const accountMailer = deps.accountMailer ?? makeSmtpAccountMailer();
	const accountRepository = makeDrizzleAccountRepository(db);
	const accountReadModel = makeDrizzleAccountReadModel(db);
	const unitOfWork = makeUnitOfWork(db, (tx) => ({
		accountRepository: makeDrizzleAccountRepository(tx),
		events: makeEventRecorder<AccountEvent>(tx, newId)
	}));

	return {
		getAccount: makeGetAccount({ accountReadModel }),
		renameAccount: makeRenameAccount({ accountRepository }),
		changePassword: makeChangePassword({ credentials, unitOfWork, now }),
		requestEmailChange: makeRequestEmailChange({ credentials }),
		deleteAccount: makeDeleteAccount({ unitOfWork, credentials }),

		// Reactions to events, listed in src/lib/server/event-handlers.ts
		emailPasswordChanged: makeEmailPasswordChanged({ accountMailer })
	};
}

/** The accounts feature on the app's database, for the entry points. */
export const accounts = makeAccounts({ db: appDatabase, newId: newUuid });

export {
	PERSON_NAME_MAX_LENGTH,
	personName,
	SameEmailError,
	WrongPasswordError
} from './domain/account.ts';
export type { AccountDeleted, AccountEvent, PasswordChanged } from './domain/events.ts';
