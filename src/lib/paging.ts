/**
 * Which page of a list an address asks for (`?before=` or `?after=` a cursor), for the list's
 * query: `getNotes(pageIn(page.url))`. It is in the address so that a page can be shared,
 * reloaded and gone back to, and works without JavaScript. PageLinks makes the addresses.
 */
export function pageIn(url: { searchParams: Pick<URLSearchParams, 'get'> }) {
	return {
		before: url.searchParams.get('before') ?? undefined,
		after: url.searchParams.get('after') ?? undefined
	};
}
