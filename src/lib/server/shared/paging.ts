// Lists that grow are read a page at a time, newest first: see "Lists that grow" in AGENTS.md.
//
// A page is found by a cursor, a place in the list such as the id of its last row, not by a
// number. Page 3 means something else once rows are added or deleted, so someone paging would
// see a row twice or never; "older than this one" stays right.

/** How many rows a page has. */
export const PAGE_SIZE = 50;

/** Which page someone asks for: rows older than one cursor, newer than another, or the newest. */
export type PageInput = { readonly before?: string; readonly after?: string };

/** What a use case asks its read model for: up to `limit` rows on one side of a cursor. */
export type PageRequest<Cursor> = {
	readonly limit: number;
	readonly before?: Cursor;
	readonly after?: Cursor;
};

/** What a read model answers: rows, newest first, and whether more lie beyond them. */
export type PageSlice<Row> = { readonly rows: Row[]; readonly more: boolean };

/** A page for the screen. `newer` and `older` lead to the pages either side, or are null. */
export type Page<Row> = {
	readonly rows: Row[];
	readonly newer: string | null;
	readonly older: string | null;
};

/**
 * Reads the page that `input` asks for. `read` turns a cursor from an address into the domain's
 * type, and throws if it is not one; `load` asks the read model; `write` makes the cursor for a
 * row.
 */
export async function readPage<Row, Cursor>(
	input: PageInput,
	{
		read,
		load,
		write,
		limit = PAGE_SIZE
	}: {
		read: (value: string) => Cursor;
		load: (page: PageRequest<Cursor>) => Promise<PageSlice<Row>>;
		/** After `load`, so that TypeScript knows what a row is. */
		write: (row: Row) => string;
		/** Tests pass a small one. */
		limit?: number;
	}
): Promise<Page<Row>> {
	const before = input.before ? read(input.before) : undefined;
	const after = !before && input.after ? read(input.after) : undefined;

	let { rows, more } = await load({ limit, before, after });
	let newest = !before && !after;
	// Going newer and reaching the end, show the whole newest page, not the few rows that were
	// left over. And when everything on a page has gone, as after deleting the last row on it,
	// show the newest page, not a list that looks empty.
	if ((after && !more) || (!newest && !rows.length)) {
		({ rows, more } = await load({ limit }));
		newest = true;
	}

	const first = rows.at(0);
	const last = rows.at(-1);
	// Going newer, the page just left is older. Going older, the page just left is newer.
	const hasOlder = more || (!!after && !newest);
	return {
		rows,
		newer: !newest && first ? write(first) : null,
		older: hasOlder && last ? write(last) : null
	};
}
