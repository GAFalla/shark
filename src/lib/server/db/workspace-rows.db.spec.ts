import { eq, sql } from 'drizzle-orm';
import { describe, expect, test } from 'vitest';
import { auditEntry, note, organization, user } from '#lib/server/db/schema.ts';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import type { Actor } from '#lib/server/shared/actor.ts';
import { newUuid } from '#lib/server/uuid.ts';
import type { Database } from './index.ts';
import { acrossWorkspaces, inWorkspace } from './scope.ts';
import { APP_ROLE } from './workspace-rows.ts';

// The database's own check that a query reaches one workspace's rows only
// (src/lib/server/db/workspace-rows.ts), tested as the app's role, which is how the app connects.

/**
 * Better Auth's tables that have an organization_id but no policy, because Better Auth queries
 * them itself and cannot say which workspace it works in. Its organization plugin checks
 * membership before it reads or writes them.
 */
const exempt = new Set(['member', 'invitation']);

type NoteRow = typeof note.$inferInsert;
const noteText = (text: string) => text as NoteRow['text'];

function addNote(tx: Database, author: Actor, text = 'A note') {
	const row = {
		id: newUuid() as NoteRow['id'],
		workspaceId: author.workspace.id,
		authorId: author.id,
		text: noteText(text)
	};
	return inWorkspace(tx, author.workspace.id, (scoped) => scoped.insert(note).values(row)).then(
		() => row
	);
}

describe('workspace row-level security', () => {
	test('tests run as the app role, which the policies apply to', () =>
		inRolledBackTransaction(async (tx) => {
			const [row] = await tx.execute<{ role: string; bypass: boolean }>(
				sql`select current_user as role, rolbypassrls as bypass from pg_roles where rolname = current_user`
			);
			expect(row).toEqual({ role: APP_ROLE, bypass: false });
		}));

	test('every table with an organization_id has row-level security and the workspace policy', () =>
		inRolledBackTransaction(async (tx) => {
			const tables = await tx.execute<{ table: string; secured: boolean; policies: string[] }>(sql`
				select c.relname as table, c.relrowsecurity as secured,
					coalesce(array_agg(p.policyname) filter (where p.policyname is not null), '{}') as policies
				from information_schema.columns col
				join pg_class c on c.relname = col.table_name
				join pg_namespace n on n.oid = c.relnamespace and n.nspname = col.table_schema
				left join pg_policies p on p.schemaname = n.nspname and p.tablename = c.relname
				where col.table_schema = 'public' and col.column_name = 'organization_id'
				group by c.relname, c.relrowsecurity
				order by c.relname`);

			const ours = tables.filter((table) => !exempt.has(table.table));
			expect(ours.map((table) => table.table)).toEqual(['audit_entry', 'note']);
			for (const table of ours) {
				expect(table, table.table).toMatchObject({ secured: true, policies: ['workspace_rows'] });
			}
		}));

	test('a query reaches its own workspace’s rows only', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob');
			const adas = await addNote(tx, ada);
			await addNote(tx, bob);

			// No `where`: the database alone keeps Bob's note out.
			const seen = await inWorkspace(tx, ada.workspace.id, (scoped) =>
				scoped.select({ id: note.id }).from(note)
			);
			expect(seen).toEqual([{ id: adas.id }]);
		}));

	test('a query that does not say where it works finds nothing', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			await addNote(tx, ada);

			expect(await tx.select().from(note)).toEqual([]);
			expect(await tx.select().from(auditEntry)).toEqual([]);
		}));

	test('cannot write a row into another workspace, or change or delete one there', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob');
			const bobs = await addNote(tx, bob, 'Bob’s note');

			await expect(
				inWorkspace(tx, ada.workspace.id, (scoped) =>
					scoped.insert(note).values({ ...bobs, id: newUuid() as NoteRow['id'] })
				)
			).rejects.toThrow();

			await inWorkspace(tx, ada.workspace.id, async (scoped) => {
				await scoped
					.update(note)
					.set({ text: noteText('Changed') })
					.where(eq(note.id, bobs.id));
				await scoped.delete(note).where(eq(note.id, bobs.id));
			});
			const [after] = await inWorkspace(tx, bob.workspace.id, (scoped) =>
				scoped.select().from(note).where(eq(note.id, bobs.id))
			);
			expect(after?.text).toBe('Bob’s note');
		}));

	test('cannot move a row to another workspace', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob');
			const adas = await addNote(tx, ada);

			await expect(
				inWorkspace(tx, ada.workspace.id, (scoped) =>
					scoped.update(note).set({ workspaceId: bob.workspace.id }).where(eq(note.id, adas.id))
				)
			).rejects.toThrow();
		}));

	test('acrossWorkspaces reaches every workspace', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob');
			const adas = await addNote(tx, ada);
			const bobs = await addNote(tx, bob);

			const seen = await acrossWorkspaces(tx, (scoped) =>
				scoped.select({ id: note.id }).from(note)
			);
			expect(seen.map((row) => row.id)).toEqual(expect.arrayContaining([adas.id, bobs.id]));
		}));

	test('a nested scope ends with its work, leaving the outer one as it was', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob');
			const adas = await addNote(tx, ada);
			const bobs = await addNote(tx, bob);
			const ids = (scoped: Database) =>
				scoped
					.select({ id: note.id })
					.from(note)
					.then((rows) => rows.map((row) => row.id));

			await inWorkspace(tx, ada.workspace.id, async (outer) => {
				expect(await inWorkspace(outer, bob.workspace.id, ids)).toEqual([bobs.id]);
				expect(await ids(outer)).toEqual([adas.id]);

				await expect(
					inWorkspace(outer, bob.workspace.id, () => Promise.reject(new Error('Failed')))
				).rejects.toThrow('Failed');
				expect(await ids(outer)).toEqual([adas.id]);
			});
			expect(await ids(tx)).toEqual([]);
		}));

	test('deleting a workspace or a user still reaches their rows', () =>
		inRolledBackTransaction(async (tx) => {
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			const cid = await addTestActor(tx, 'Cid');
			await addNote(tx, bob);
			const cids = await addNote(tx, cid);
			const entryId = newUuid() as typeof auditEntry.$inferInsert.id;
			await inWorkspace(tx, ada.workspace.id, (scoped) =>
				scoped.insert(auditEntry).values({
					id: entryId,
					workspaceId: ada.workspace.id,
					actorId: bob.id,
					actorName: bob.name,
					action: 'workspace.created',
					eventId: newUuid(),
					occurredAt: new Date()
				})
			);

			await tx.delete(user).where(eq(user.id, bob.id));
			const [entry] = await inWorkspace(tx, ada.workspace.id, async (scoped) => {
				expect(await scoped.select().from(note)).toEqual([]);
				return scoped.select().from(auditEntry).where(eq(auditEntry.id, entryId));
			});
			expect(entry).toMatchObject({ actorId: null, actorName: 'Bob' });

			await tx.delete(organization).where(eq(organization.id, cid.workspace.id));
			const left = await acrossWorkspaces(tx, (scoped) =>
				scoped.select().from(note).where(eq(note.id, cids.id))
			);
			expect(left).toEqual([]);
		}));
});
