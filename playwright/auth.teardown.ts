import { deleteUser, sharedUser, test as teardown } from './fixtures.ts';

// Runs once after the tests.
teardown('remove the shared account', async () => {
	await deleteUser(sharedUser.email);
});
