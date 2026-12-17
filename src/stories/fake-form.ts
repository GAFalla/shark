import type { RemoteForm } from '$app/server';

/**
 * Stands in for a remote form in a story: `fakeForm(() => answer)` runs its function when it is
 * sent, instead of calling the server. The function answers true when it worked, or throws.
 */
export function fakeForm(submit: () => Promise<boolean>) {
	return {
		enhance: (callback: (form: { submit: () => Promise<boolean> }) => unknown) => ({
			onsubmit: (event: SubmitEvent) => {
				event.preventDefault();
				void callback({ submit });
			}
		})
	} as unknown as Pick<RemoteForm<void, unknown>, 'enhance'>;
}
