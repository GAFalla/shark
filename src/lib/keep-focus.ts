import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';

// When a row is deleted, the button that had focus goes with it, and the browser drops focus to
// the start of the page: someone using a keyboard or a screen reader has to find their place
// again. `keepFocus()` on a list puts focus where the row was instead, as the WAI-ARIA dialog
// pattern does when the element that opened a dialog no longer exists:
//
// - on the same control in the row that took its place, or in the row above if it was the last;
// - on that row itself, if it has no such control;
// - on the heading of the list's section, or the page's, once the list is empty.
//
// It acts only when focus was lost, never taking it from somewhere they have moved on to. A
// dialog that removed the row hands focus to it on closing, through `placeLostFocus`.
//
// When a row is put back, as by "Undo", `focusWhenBack` puts focus on it: at once if it is on the
// page, or as soon as the list draws it, which may be later than the server's answer.

/** What a list is made of: Items in an Item.Group, or the rows of a table's body. */
const ROWS = ':scope > [role="listitem"], :scope > tr';

const FOCUSABLE =
	'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

interface Place {
	row: Element;
	index: number;
	control: number;
}

/** A row's removal, waiting for the dialog that has focus to close. */
let waiting: (() => void) | undefined;
/** A dialog has just closed and left focus to the list whose row it removed. */
let handedOver = false;

/**
 * For a dialog as it closes, when what opened it has gone: puts focus where the row it removed
 * was. The list may not have noticed yet, as the row can go in the same moment; it takes focus
 * when it does.
 */
export function placeLostFocus() {
	const place = waiting;
	waiting = undefined;
	if (place) return place();
	handedOver = true;
	// Only for this moment: a hand-over nobody took must not move focus later.
	setTimeout(() => (handedOver = false));
}

/** The `data-row` of a row on its way back, to take focus when it is drawn. */
let returning: string | undefined;

/** How long a row has to come back before it no longer takes focus. */
const RETURN_MS = 10_000;

/**
 * Puts focus on a row that is being put back, such as a note after "Undo": its first control, or
 * the row itself. Give each row `data-row` with its id.
 */
export function focusWhenBack(row: string) {
	returning = row;
	findReturning();
	// A row that never comes back must not take focus long after.
	setTimeout(() => {
		if (returning === row) returning = undefined;
	}, RETURN_MS);
}

function findReturning() {
	if (returning === undefined) return;
	const row = document.querySelector<HTMLElement>(`[data-row="${CSS.escape(returning)}"]`);
	if (!row) return;
	returning = undefined;
	focus(row.querySelector<HTMLElement>(FOCUSABLE) ?? row);
}

function lost() {
	const active = document.activeElement;
	return !active || active === document.body || !active.isConnected;
}

function focus(element: HTMLElement) {
	if (!element.matches(FOCUSABLE)) element.tabIndex = -1;
	element.focus();
}

/** Keeps focus in a list when the row that had it goes. Put it on the list: an Item.Group or a Table.Body. */
export function keepFocus(): Attachment<HTMLElement> {
	return (list) => {
		let last: Place | undefined;
		// Found now, while the list is on the page.
		const sectionHeading = list.closest('section')?.querySelector<HTMLElement>('h2');
		const pageHeading = document.querySelector<HTMLElement>('main h1');

		function restore({ index, control }: Place) {
			const rows = [...list.querySelectorAll<HTMLElement>(ROWS)];
			const row = list.isConnected ? rows[Math.min(index, rows.length - 1)] : undefined;
			if (!row) {
				// The section may have gone with its last row.
				const heading = [sectionHeading, pageHeading].find((each) => each?.isConnected);
				if (heading) focus(heading);
				return;
			}
			const controls = [...row.querySelectorAll<HTMLElement>(FOCUSABLE)];
			focus(controls[Math.min(control, controls.length - 1)] ?? row);
		}

		/** Called after rows may have gone: puts focus back if it went with one. */
		function check() {
			if (!last || last.row.isConnected) return;
			const place = last;
			last = undefined;
			if (lost() || handedOver) {
				handedOver = false;
				restore(place);
			} else if (document.activeElement?.closest('[role="dialog"], [role="alertdialog"]')) {
				waiting = () => restore(place);
			}
		}

		const stop = on(list, 'focusin', (event) => {
			if (!(event.target instanceof HTMLElement)) return;
			const rows = [...list.querySelectorAll(ROWS)];
			const row = rows.find((each) => each.contains(event.target as Node));
			if (!row) return;
			last = {
				row,
				index: rows.indexOf(row),
				control: [...row.querySelectorAll(FOCUSABLE)].indexOf(event.target)
			};
		});
		const watching = new MutationObserver(() => {
			check();
			findReturning();
		});
		watching.observe(list, { childList: true });
		// The row coming back may be the first, bringing the list with it.
		findReturning();

		return () => {
			stop();
			watching.disconnect();
			// The list itself is going, as when its last row goes and an empty state takes its
			// place: a heading is the place. Not when the page is going, which leaves the new page's
			// focus to SvelteKit.
			queueMicrotask(() => {
				if (pageHeading?.isConnected) check();
			});
		};
	};
}
