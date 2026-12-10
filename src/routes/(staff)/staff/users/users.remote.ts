import { command, form, query } from '$app/server';
import { staff } from '#lib/server/access.ts';
import { users } from '#lib/server/users/index.ts';
import { banSchema, unbanSchema, userSearchSchema } from './users.schema.ts';

// Entry points for the staff users page. Remote functions in the (staff) route group may only
// use the `staff` wrapper. Whom staff may ban is decided in src/lib/server/users/, not here.

export const findUsers = query(
	userSearchSchema,
	staff((staffActor, { search }) => users.findUsers(staffActor, { search }))
);

export const banUser = form(
	banSchema,
	staff(async (staffActor, { userId, reason, search }) => {
		await users.banUser(staffActor, { userId, reason });
		void findUsers({ search }).refresh();
	})
);

// A command, not a form: unbanning is one click from a menu.
export const unbanUser = command(
	unbanSchema,
	staff(async (staffActor, { userId, search }) => {
		await users.unbanUser(staffActor, { userId });
		void findUsers({ search }).refresh();
	})
);
