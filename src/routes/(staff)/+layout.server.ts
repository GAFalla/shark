import { guardPage } from '#lib/server/access.ts';
import type { LayoutServerLoad } from './$types';

// Refuses a page the visitor may not open, so they see the app's error page. It loads nothing:
// pages read their data with remote queries. See `guardPage`.
export const load: LayoutServerLoad = (event) => guardPage(event);
