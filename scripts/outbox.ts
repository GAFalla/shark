// Looks after the outbox (src/lib/server/outbox/) by hand, for the rare delivery that needs it:
//
//   pnpm outbox:failed                 what the outbox gave up on, and what it is still retrying
//   pnpm outbox:retry <id> [<id> …]    put those deliveries back in the queue
//   pnpm outbox:retry --all            put every delivery it gave up on back
//
// It uses DATABASE_URL, so with production's it looks after production. Nothing here shows what
// an event holds, only its type, which handler failed and the error.

import postgres from 'postgres';
import { failedDeliveries, retryDeliveries } from './outbox-queries.ts';

const [command, ...rest] = process.argv.slice(2);
const usage = `Usage:
  pnpm outbox:failed
  pnpm outbox:retry <id> [<id> …]
  pnpm outbox:retry --all`;

try {
	process.loadEnvFile();
} catch (error) {
	if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
if (!process.env.DATABASE_URL) {
	console.error('DATABASE_URL is not set.');
	process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
try {
	if (command === 'failed') {
		const failed = await failedDeliveries(sql);
		if (!failed.length) console.log('Nothing has failed.');
		for (const delivery of failed) {
			const when = delivery.state === 'dead' ? 'gave up' : 'next try';
			console.log(
				`${delivery.id}  ${delivery.state.padEnd(8)}  ${delivery.eventType} → ${delivery.handler}\n` +
					`    ${delivery.attempts} attempt(s), ${when} ${delivery.at.toISOString()}\n` +
					`    ${delivery.lastError ?? ''}\n`
			);
		}
	} else if (command === 'retry' && rest.length) {
		const retried = await retryDeliveries(sql, rest.includes('--all') ? 'all' : rest);
		console.log(
			retried.length
				? `Put ${retried.length} back in the queue:\n  ${retried.join('\n  ')}`
				: 'Nothing to retry: no matching delivery the outbox gave up on.'
		);
	} else {
		console.error(usage);
		process.exitCode = 1;
	}
} finally {
	await sql.end();
}
