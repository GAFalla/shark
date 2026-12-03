import { db } from '#lib/server/db/index.ts';
import { makeAddNote } from './application/commands/add-note.ts';
import { makeDeleteNote } from './application/commands/delete-note.ts';
import { makeListAllNotes } from './application/queries/list-all-notes.ts';
import { makeListMyNotes } from './application/queries/list-my-notes.ts';
import { makeDrizzleNoteReadModel } from './infrastructure/drizzle-note-read-model.ts';
import { makeDrizzleNoteRepository } from './infrastructure/drizzle-note-repository.ts';

// The notes feature as the rest of the app sees it. Entry points import from this file only:
// lint stops them reaching into domain/, application/ or infrastructure/. This is also where
// the adapters are plugged into the use cases, so the use cases never see the database.

const noteRepository = makeDrizzleNoteRepository(db);
const noteReadModel = makeDrizzleNoteReadModel(db);

export const addNote = makeAddNote({ noteRepository });
export const deleteNote = makeDeleteNote({ noteRepository });
export const listMyNotes = makeListMyNotes({ noteReadModel });
export const listAllNotes = makeListAllNotes({ noteReadModel });

export type { Note } from './domain/note.ts';
export type { NoteWithOwner } from './application/ports/note-read-model.ts';
