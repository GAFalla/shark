import { redirect } from '@sveltejs/kit';
import { callAuth } from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

// Where the link in the "Confirm your email address" email leads. Better Auth checks the token,
// marks the address as confirmed and signs the person in.
export const GET: RequestHandler = async ({ url }) => {
	const token = url.searchParams.get('token');
	const result = token ? await callAuth('/verify-email', null, { token }) : undefined;

	redirect(303, result?.ok ? '/' : '/sign-in?notice=link-expired');
};
