import { redirect } from '@sveltejs/kit';
import { callAuth } from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

// Where the links in these emails lead, with the token Better Auth checks:
// - "Confirm your email address", after signing up: confirms it and signs the person in.
// - Changing an address (`change=confirm`, from the current address): approves the change, and
//   Better Auth sends a link to the new address.
// - Then `change=verify`, from the new address: the address changes.
//
// It is in (open), so it works for visitors who are signed out (the first) and signed in (the
// others, usually).
export const GET: RequestHandler = async ({ url }) => {
	const token = url.searchParams.get('token');
	const change = url.searchParams.get('change');
	const result = token ? await callAuth('/verify-email', null, { token }) : undefined;

	if (change === 'confirm' || change === 'verify') {
		const notice = !result?.ok
			? 'email-link-expired'
			: change === 'confirm'
				? 'email-change-approved'
				: 'email-changed';
		redirect(303, `/account?notice=${notice}`);
	}
	redirect(303, result?.ok ? '/' : '/sign-in?notice=link-expired');
};
