import postgres from 'postgres';
import { expect, test } from 'vitest';
import { failedDeliveries, retryDeliveries } from '../../../../scripts/outbox-queries.ts';
import { newUuid } from '#lib/server/uuid.ts';

// What `pnpm outbox:failed` and `pnpm outbox:retry` do, against Postgres, in a transaction that
// is rolled back. Only this test's deliveries are looked at, since others may be in the table.

const rollback = new Error('roll back');

test('lists failed deliveries, and puts the dead ones back in the queue', async () => {
	const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
	try {
		await sql.begin(async (tx) => {
			const eventId = newUuid();
			await tx`insert into outbox_event (id, kind, type, payload, dispatched_at)
				values (${eventId}, 'domain', 'test.pinged', ${tx.json({ type: 'test.pinged' })}, now())`;
			const delivery = async (handler: string, status: string, error: string | null) => {
				const id = newUuid();
				await tx`insert into outbox_delivery (id, event_id, handler, status, attempts, last_error, finished_at)
					values (${id}, ${eventId}, ${handler}, ${status}, 3, ${error},
						${status === 'pending' ? null : new Date()})`;
				return id;
			};
			const dead = await delivery('gave-up', 'dead', 'Error: mailbox full');
			const retrying = await delivery('retrying', 'pending', 'Error: timeout');
			const done = await delivery('worked', 'done', null);
			const mine = (list: { id: string }[]) =>
				list.filter(({ id }) => [dead, retrying, done].includes(id));

			expect(mine(await failedDeliveries(tx))).toMatchObject([
				{ id: dead, state: 'dead', eventType: 'test.pinged', handler: 'gave-up', attempts: 3 },
				{ id: retrying, state: 'retrying', lastError: 'Error: timeout' }
			]);

			// Only a dead delivery is retried; the others are left as they are.
			expect(await retryDeliveries(tx, [dead, retrying, done])).toEqual([dead]);
			const [row] = await tx`select status, attempts, finished_at from outbox_delivery
				where id = ${dead}`;
			expect(row).toMatchObject({ status: 'pending', attempts: 0, finished_at: null });

			// --all puts back every dead one.
			await tx`update outbox_delivery set status = 'dead' where id = ${dead}`;
			expect(await retryDeliveries(tx, 'all')).toContain(dead);

			throw rollback;
		});
	} catch (caught) {
		if (caught !== rollback) throw caught;
	} finally {
		await sql.end();
	}
});
