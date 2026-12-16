import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { toastFailure } from './toast-failure.ts';

// The toast for something done at once that can be undone, such as deleting a note. Doing it and
// offering "Undo" is quicker than asking first, and forgives a slip that a question would not:
// people learn to press "Delete" twice. See "Deleting and undoing" in AGENTS.md.

/** Longer than other toasts, because there is something to read, decide and reach. */
export const UNDO_MS = 10_000;

/**
 * Says what was done, with an "Undo" button:
 * `toastUndo(m.notes_deleted(), { undo: () => restoreNote({ id }), undone: …, failed: … })`.
 * The time stops while the pointer is over it or the page is hidden. From the keyboard, Alt+T
 * goes to it and stops the time too.
 */
export function toastUndo(
	message: string,
	{
		undo,
		undone,
		failed
	}: {
		/** Puts back what was there. */
		undo: () => Promise<unknown>;
		/** The toast once it is back. */
		undone: string;
		/** The toast when it could not be put back. */
		failed: string;
	}
) {
	toast.success(message, {
		duration: UNDO_MS,
		action: {
			label: m.undo(),
			onClick: () => {
				void undo().then(
					() => toast.success(undone),
					(caught: unknown) => toastFailure(failed, caught)
				);
			}
		}
	});
}
