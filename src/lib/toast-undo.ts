import { settled } from 'svelte';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { toastFailure } from './toast-failure.ts';

// The toast for something done at once that can be undone, such as deleting a note. Doing it and
// offering "Undo" is quicker than asking first, and forgives a slip that a question would not:
// people learn to press "Delete" twice. See "Deleting and undoing" in AGENTS.md.
//
// It stays until it is closed or another takes its place. A timer would be a race that people
// who use a keyboard, a screen reader or a switch can lose, and "Undo" is the only way back
// (WCAG 2.2.1 Timing Adjustable; Material: "Actionable snackbars shouldn't auto-dismiss").

/** One "Undo" at a time: a new one takes the place of the last, whose change then stands. */
const UNDO_TOAST = 'undo';

/**
 * Says what was done, with an "Undo" button:
 * `toastUndo(m.notes_deleted(), { undo: () => restoreNote({ id }), undone: …, failed: … })`.
 * Once undone, the toast says so in the same place and goes by itself.
 */
export function toastUndo(
	message: string,
	{
		undo,
		undone,
		failed,
		restored
	}: {
		/** Puts back what was there. */
		undo: () => Promise<unknown>;
		/** The toast once it is back. */
		undone: string;
		/** The toast when it could not be put back. */
		failed: string;
		/**
		 * Runs once it is back on the page, to put focus on it: the "Undo" button that had focus has
		 * gone with its toast.
		 */
		restored?: () => void;
	}
) {
	let undoing = false;
	toast.success(message, {
		id: UNDO_TOAST,
		duration: Number.POSITIVE_INFINITY,
		closeButton: true,
		action: {
			label: m.undo(),
			onClick: (event) => {
				// Keep the toast, so the answer takes its place rather than appearing elsewhere.
				event.preventDefault();
				if (undoing) return;
				undoing = true;
				undo().then(
					async () => {
						toast.success(undone, {
							id: UNDO_TOAST,
							action: undefined,
							closeButton: undefined,
							duration: undefined
						});
						// Once the page has drawn it, including data it awaits.
						await settled();
						restored?.();
					},
					(caught: unknown) => toastFailure(failed, caught, UNDO_TOAST)
				);
			}
		}
	});
}
