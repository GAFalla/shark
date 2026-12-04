import type { AccountMembership } from './account.ts';

// What deleting an account does to the workspaces it belongs to.

/**
 * The workspaces that stop the account being deleted: ones it is the only owner of, with other
 * people in them, who would be left with nobody to run it. The person makes someone else an
 * owner first, or removes the others.
 */
export function deletionBlockers(memberships: readonly AccountMembership[]) {
	return memberships.filter(
		(membership) => membership.role === 'owner' && membership.owners <= 1 && membership.members > 1
	);
}

/** The workspaces with nobody else in them, which are deleted with the account. */
export function deletedWithAccount(memberships: readonly AccountMembership[]) {
	return memberships.filter((membership) => membership.members <= 1);
}
