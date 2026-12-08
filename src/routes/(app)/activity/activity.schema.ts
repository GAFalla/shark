import * as v from 'valibot';

// Shared by the server handlers in activity.remote.ts and the page that calls them.

/** A page of the audit log. The audit domain reads the cursors (`readCursor`). */
export const activityPageSchema = v.object({
	/** The cursor of an earlier page: entries older than it. */
	before: v.optional(v.string()),
	/** Or entries newer than it. */
	after: v.optional(v.string())
});
