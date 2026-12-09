<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, within } from 'storybook/test';
	import UnsavedChangesDialog from '#lib/components/forms/unsaved-changes-dialog.svelte';

	// What src/lib/unsaved-changes.svelte.ts shows when someone follows a link away from an edit
	// not saved. The end-to-end tests in src/routes/(app)/account/ show it doing that.

	const { Story } = defineMeta({
		title: 'Forms/Unsaved changes dialog',
		component: UnsavedChangesDialog,
		args: { open: true, onleave: fn() }
	});
</script>

<Story
	name="Asking"
	play={async ({ canvasElement, args }) => {
		// The dialog is portalled to the body, outside the story's own element.
		const body = within(canvasElement.ownerDocument.body);
		const asking = await body.findByRole('alertdialog', { name: 'Leave without saving?' });
		await expect(asking).toHaveAccessibleDescription(
			'Your changes here are not saved. If you leave, they will be undone.'
		);
		// Where focus starts (on Stay) is checked as it opens, in src/routes/(app)/account/account.e2e.ts.

		await userEvent.click(within(asking).getByRole('button', { name: 'Leave without saving' }));
		await expect(args.onleave).toHaveBeenCalledOnce();
	}}
/>
