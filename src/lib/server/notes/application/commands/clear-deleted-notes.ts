import type { Clock } from '#lib/server/shared/clock.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** How long a note its author deleted is kept. "Undo" is offered for seconds, so this is ample. */
export const KEEP_DELETED_NOTES_MS = 60 * 60 * 1000;

/**
 * Deletes for good the notes that can no longer be brought back. The server runs it by itself
 * (src/lib/server/clean-up.ts), so it takes no actor.
 */
export function makeClearDeletedNotes({
	noteRepository,
	now
}: {
	noteRepository: Pick<NoteRepository, 'deleteSetAside'>;
	now: Clock;
}) {
	return () => noteRepository.deleteSetAside(new Date(now().getTime() - KEEP_DELETED_NOTES_MS));
}
