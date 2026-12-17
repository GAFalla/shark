import { query } from '$app/server';
import { pageSchema } from '#lib/paging.schema.ts';
import { authed } from '#lib/server/access.ts';
import { audit } from '#lib/server/audit/index.ts';

// The activity page reads the audit log a page at a time. Who may is decided in
// src/lib/server/audit/.

export const getActivity = query(
	pageSchema,
	authed((actor, page) => audit.listAuditLog(actor, page))
);
