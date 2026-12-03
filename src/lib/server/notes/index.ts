import { db } from '#lib/server/db/index.ts';
import { makeAddNote } from './application/commands/add-note.ts';
import { makeDeleteNote } from './application/commands/delete-note.ts';
import { makeListAllNotes } from './application/queries/list-all-notes.ts';
import { makeListMyNotes } from './application/queries/list-my-notes.ts';
import { makeDrizzleNoteStore } from './infrastructure/drizzle-note-store.ts';

// The notes feature as the rest of the app sees it. Entry points import from this file only:
// lint stops them reaching into domain/, application/ or infrastructure/. This is also where
// the adapters are plugged into the use cases, so the use cases never see the database.

const notes = makeDrizzleNoteStore(db);

export const addNote = makeAddNote({ notes });
export const deleteNote = makeDeleteNote({ notes });
export const listMyNotes = makeListMyNotes({ notes });
export const listAllNotes = makeListAllNotes({ notes });

export type { Note, NoteWithOwner } from './domain/note.ts';
