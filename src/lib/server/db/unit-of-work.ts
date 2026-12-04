import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { Database } from './index.ts';

/**
 * A unit of work on Postgres: each `run` opens a transaction and builds the ports on it with
 * `bind`. On a database that is already a transaction, as in tests, it nests as a savepoint.
 */
export function makeUnitOfWork<Ports>(
	db: Database,
	bind: (tx: Database) => Ports
): UnitOfWork<Ports> {
	return { run: (work) => db.transaction((tx) => work(bind(tx))) };
}
