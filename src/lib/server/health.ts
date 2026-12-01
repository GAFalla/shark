import { sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';

/** Whether the database answers, within the time a host allows for a health check. */
export async function databaseIsReachable(timeoutMs = 2000) {
	const timeout = new Promise<false>((resolve) => setTimeout(() => resolve(false), timeoutMs));
	const query = db.execute(sql`select 1`).then(
		() => true,
		() => false
	);
	return Promise.race([query, timeout]);
}
