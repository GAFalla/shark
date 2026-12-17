import { asc, desc } from 'drizzle-orm';
import type { PageRequest, PageSlice } from '#lib/server/shared/paging.ts';

/**
 * Reads one page of a list for a read model. `query` gets the direction to order by and how many
 * rows to take:
 *
 * ```ts
 * slicePage(page, (order, limit) =>
 * 	tx.select(…).from(note).where(…).orderBy(order(note.id)).limit(limit)
 * );
 * ```
 *
 * Order by the id, which is a UUID v7 and so in the order rows were made, unless the list is
 * ordered by something else. Do not order by a `created_at` the database filled in: it counts
 * microseconds and a JavaScript date does not, so a cursor made from it would skip rows.
 */
export async function slicePage<Row, Cursor>(
	{ limit, after }: PageRequest<Cursor>,
	query: (order: typeof asc | typeof desc, limit: number) => PromiseLike<Row[]>
): Promise<PageSlice<Row>> {
	// Going newer starts from the row next to the cursor, so the order is reversed for reading and
	// put right afterwards. One row more than asked for shows whether there are more beyond.
	const found = await query(after ? asc : desc, limit + 1);
	const rows = found.slice(0, limit);
	return { rows: after ? rows.reverse() : rows, more: found.length > limit };
}
