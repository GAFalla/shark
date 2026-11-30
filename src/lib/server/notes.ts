import { and, desc, eq } from 'drizzle-orm';
import type { AdminUser } from '#lib/server/access.ts';
import type { User } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { note, user as userTable } from '#lib/server/db/schema.ts';

// A worked example of the data layer. Remote functions, load functions and endpoints never
// query the database themselves: they call functions like these.
//
// Each function takes the caller as its first argument and decides what that caller may touch
// inside the query. A function for admins only takes an `AdminUser`, so the type system refuses
// callers that have not been checked.

/** The notes that belong to this user, newest first. */
export function listNotes(user: User) {
	return db
		.select({ id: note.id, text: note.text })
		.from(note)
		.where(eq(note.ownerId, user.id))
		.orderBy(desc(note.createdAt));
}

export async function createNote(user: User, text: string) {
	await db.insert(note).values({ ownerId: user.id, text });
}

/** Deletes the note only if it belongs to this user. Any other id is silently ignored. */
export async function deleteNote(user: User, id: string) {
	await db.delete(note).where(and(eq(note.id, id), eq(note.ownerId, user.id)));
}

/** Every user's notes with their owner's email, newest first. */
export function listAllNotes(_admin: AdminUser) {
	return db
		.select({ id: note.id, text: note.text, owner: userTable.email })
		.from(note)
		.innerJoin(userTable, eq(note.ownerId, userTable.id))
		.orderBy(desc(note.createdAt));
}
