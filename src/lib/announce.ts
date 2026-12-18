import type { Attachment } from 'svelte/attachments';

// Says something to screen readers without moving focus or showing it, through one polite live
// region in the root layout (`liveRegion`). For what happens where they are not looking, such as
// a field going wrong as they leave it. A toast or an Alert announces itself; use this only for
// what nothing else says.
//
// Several things at once are not read: they are the result of one action that says them its own
// way, such as a refused form moving focus to its first mistake.

/** How long a message stays in the live region after it is read out. */
const CLEAR_MS = 5000;

let region: HTMLElement | undefined;
let waiting: string[] = [];

/** Put on the one element that reads things out: a `role="status"` that is visually hidden. */
export const liveRegion: Attachment<HTMLElement> = (element) => {
	region = element;
	return () => {
		if (region === element) region = undefined;
	};
};

/** Reads a message out, politely: once the screen reader has finished what it is saying. */
export function announce(message: string) {
	waiting.push(message);
	if (waiting.length > 1) return;
	queueMicrotask(() => {
		const said = waiting;
		waiting = [];
		const [only] = said;
		if (said.length !== 1 || only === undefined || !region) return;
		const target = region;
		// Emptied first, then filled a moment later, so the same message said twice is read twice.
		target.textContent = '';
		setTimeout(() => (target.textContent = only), 100);
		// Then emptied again once it has been read: left there, it would be met again at the end of
		// the page, out of place.
		setTimeout(() => {
			if (target.textContent === only) target.textContent = '';
		}, CLEAR_MS);
	});
}
