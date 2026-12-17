import * as v from 'valibot';

/**
 * Which page of a list is asked for. Shared by every list that has pages; the feature behind each
 * reads its own cursors (`readPage` in src/lib/server/shared/paging.ts).
 */
export const pageSchema = v.object({
	/** A cursor: rows older than it. */
	before: v.optional(v.string()),
	/** Or rows newer than it. */
	after: v.optional(v.string())
});
