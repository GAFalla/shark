import type { StaffActor } from '#lib/server/shared/actor.ts';
import type { User } from './user.ts';

// What staff may do to a user. Commands ask before changing anything, and the query uses it to
// tell the screen what to offer.

/**
 * Staff may ban anyone but themselves and other staff, so that no one staff account, perhaps a
 * stolen one, can lock out the others. To ban a staff member, take their staff role away first,
 * in the database: there is no page for that, on purpose.
 */
export function canBan(staff: StaffActor, user: Pick<User, 'id' | 'isStaff'>) {
	return user.id !== staff.id && !user.isStaff;
}
