import { eq } from 'drizzle-orm';
import { describe, expect, test } from 'vitest';
import { user } from '#lib/server/db/schema.ts';
import { addTestActor, addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { makeDrizzleUserReadModel } from './infrastructure/drizzle-user-read-model.ts';
import { makeDrizzleUserRepository } from './infrastructure/drizzle-user-repository.ts';

// Other tests' users share the database, so each test searches for names of its own.
const tag = () => crypto.randomUUID().slice(0, 8);

describe('the users read model', () => {
	test('finds users by name or email address, ignoring case, by name', () =>
		inRolledBackTransaction(async (tx) => {
			const t = tag();
			const zed = await addTestUser(tx, `Zed ${t}`);
			const amy = await addTestUser(tx, `amy ${t}`);
			await addTestUser(tx, 'Someone else');
			const readModel = makeDrizzleUserReadModel(tx);

			const byName = await readModel.search(t.toUpperCase(), 10);
			expect(byName.map((found) => found.id)).toEqual([amy.id, zed.id]);

			// addTestUser's address is the user's id at example.com.
			const byEmail = await readModel.search(zed.email.toUpperCase(), 10);
			expect(byEmail.map((found) => found.id)).toEqual([zed.id]);

			expect(await readModel.search(t, 1)).toHaveLength(1);
		}));

	test('takes % and _ in a search literally', () =>
		inRolledBackTransaction(async (tx) => {
			const t = tag();
			const percent = await addTestUser(tx, `100% ${t}`);
			await addTestUser(tx, `100x ${t}`);
			const found = await makeDrizzleUserReadModel(tx).search(`0% ${t}`, 10);
			expect(found.map((each) => each.id)).toEqual([percent.id]);
			expect(await makeDrizzleUserReadModel(tx).search(`10_ ${t}`, 10)).toEqual([]);
		}));

	test('counts their workspaces, and says who is staff and who is banned, and why', () =>
		inRolledBackTransaction(async (tx) => {
			const t = tag();
			const ada = await addTestActor(tx, `Ada ${t}`);
			await addTestActor(tx, `Bob ${t}`, { workspace: ada.workspace });
			await addTestActor(tx, `Ada's second ${t}`);
			await tx.update(user).set({ role: 'user,admin' }).where(eq(user.id, ada.id));
			const lone = await addTestUser(tx, `Cid ${t}`);
			await tx.update(user).set({ banned: true, banReason: 'Spam' }).where(eq(user.id, lone.id));

			const found = await makeDrizzleUserReadModel(tx).search(t, 10);
			expect(found.find((each) => each.id === ada.id)).toMatchObject({
				isStaff: true,
				banned: false,
				banReason: null,
				workspaces: 1
			});
			expect(found.find((each) => each.id === lone.id)).toMatchObject({
				isStaff: false,
				banned: true,
				banReason: 'Spam',
				workspaces: 0
			});
		}));
});

describe('the users repository', () => {
	test('gets what a command decides on, or nothing', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestUser(tx, 'Ada');
			await tx.update(user).set({ role: 'admin', banned: true }).where(eq(user.id, ada.id));
			const repository = makeDrizzleUserRepository(tx);

			expect(await repository.get(ada.id)).toEqual({ id: ada.id, isStaff: true, banned: true });
			expect(await repository.get(crypto.randomUUID() as UserId)).toBeUndefined();
		}));
});
