import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { systemClock, type Clock } from '#lib/server/shared/clock.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeAddNote } from './application/commands/add-note.ts';
import { makeClearDeletedNotes } from './application/commands/clear-deleted-notes.ts';
import { makeDeleteNote } from './application/commands/delete-note.ts';
import { makeRestoreNote } from './application/commands/restore-note.ts';
import { makeListAllNotes } from './application/queries/list-all-notes.ts';
import { makeListWorkspaceNotes } from './application/queries/list-workspace-notes.ts';
import { makeDrizzleNoteReadModel } from './infrastructure/drizzle-note-read-model.ts';
import { makeDrizzleNoteRepository } from './infrastructure/drizzle-note-repository.ts';

// The notes feature as the rest of the app sees it. Entry points import from this file only:
// lint stops them reaching into domain/, application/ or infrastructure/.

/**
 * Plugs the adapters into the use cases. `db` is the app's database or a transaction inside it,
 * so the whole feature can run in a transaction: in a command that writes several things, or in
 * a test that is rolled back.
 */
export function makeNotes(deps: { db: Database; newId: IdGenerator; now?: Clock }) {
	const noteRepository = makeDrizzleNoteRepository(deps.db);
	const noteReadModel = makeDrizzleNoteReadModel(deps.db);
	const now = deps.now ?? systemClock;

	return {
		addNote: makeAddNote({ noteRepository, newId: deps.newId }),
		deleteNote: makeDeleteNote({ noteRepository, now }),
		restoreNote: makeRestoreNote({ noteRepository }),
		clearDeletedNotes: makeClearDeletedNotes({ noteRepository, now }),
		listWorkspaceNotes: makeListWorkspaceNotes({ noteReadModel }),
		listAllNotes: makeListAllNotes({ noteReadModel })
	};
}

/** The notes feature on the app's database, for the entry points. */
export const notes = makeNotes({ db: appDatabase, newId: newUuid });

export type { Note, NoteId, NoteText } from './domain/note.ts';
/** The rules for valid input, which the forms' schemas repeat (src/validation-rules.db.spec.ts). */
export { NOTE_TEXT_MAX_LENGTH, noteId, noteText } from './domain/note.ts';
export type { NoteInList, NoteWithOwner } from './application/ports/note-read-model.ts';
