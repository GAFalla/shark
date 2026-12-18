import { deleteTestUsers, test as teardown } from './fixtures.ts';

// Runs once after the tests. Each test deletes the accounts it made, but a run that was stopped
// partway leaves its accounts behind, so this removes every test account, the shared ones too.
teardown('remove the test accounts', async () => {
	await deleteTestUsers();
});
