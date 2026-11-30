import { adminUser, deleteUser, sharedUser, test as teardown } from './fixtures.ts';

// Runs once after the tests.
teardown('remove the shared accounts', async () => {
	await deleteUser(sharedUser.email);
	await deleteUser(adminUser.email);
});
