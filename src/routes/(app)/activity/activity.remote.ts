import { query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { audit } from '#lib/server/audit/index.ts';
import { activityPageSchema } from './activity.schema.ts';

// The activity page reads the audit log a page at a time. Who may is decided in
// src/lib/server/audit/.

export const getActivity = query(
	activityPageSchema,
	authed((actor, page) => audit.listAuditLog(actor, page))
);
