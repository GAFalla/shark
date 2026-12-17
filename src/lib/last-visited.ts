// Where each list was last seen in this tab, page and search included, so a way back to it
// returns them there rather than to its first page (`Page`'s `back`). Kept in the browser only,
// and lost when the tab loads afresh, as it does when someone leaves the app (`leaveApp`).

import { browser } from '$app/env';

const seen = new Map<string, string>();

/** Notes the address a page was shown at. */
export function remember(url: URL) {
	if (browser) seen.set(url.pathname, url.pathname + url.search);
}

/** The address of a page as it was last seen, or the address given if it has not been. */
export function lastVisited(href: string) {
	if (!browser || !href.startsWith('/')) return href;
	return seen.get(href.replace(/[?#].*/, '')) ?? href;
}
