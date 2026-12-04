import * as v from 'valibot';
import { query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { audit } from '#lib/server/audit/index.ts';

// The activity page reads the audit log a page at a time. Who may is decided in
// src/lib/server/audit/.

export const getActivity = query(
	v.object({
		/** The cursor of an earlier page: entries older than it. */
		before: v.optional(v.string()),
		/** Or entries newer than it. */
		after: v.optional(v.string())
	}),
	authed((actor, page) => audit.listAuditLog(actor, page))
);
