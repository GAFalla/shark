<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, within } from 'storybook/test';
	import UnsavedChangesDialog from '#lib/components/forms/unsaved-changes-dialog.svelte';

	// What src/lib/unsaved-changes.svelte.ts shows before something typed and not saved would be
	// lost. The end-to-end test in src/routes/(app)/workspaces.e2e.ts shows it doing that.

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
			'What you have typed is not saved. If you go on, it will be lost.'
		);
		// Where focus starts (on Stay) is checked as it opens, in src/routes/(app)/workspaces.e2e.ts.

		await userEvent.click(within(asking).getByRole('button', { name: 'Leave without saving' }));
		await expect(args.onleave).toHaveBeenCalledOnce();
	}}
/>
