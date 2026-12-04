import { query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { audit } from '#lib/server/audit/index.ts';

// The activity page reads the audit log. Who may is decided in src/lib/server/audit/.

export const getActivity = query(authed((actor) => audit.listAuditLog(actor)));
