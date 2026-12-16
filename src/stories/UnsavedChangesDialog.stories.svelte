<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, userEvent, within } from 'storybook/test';
	import UnsavedChangesDialog from '#lib/components/forms/unsaved-changes-dialog.svelte';

	const { Story } = defineMeta({
		title: 'Forms/Unsaved changes dialog',
		component: UnsavedChangesDialog,
		tags: ['autodocs'],
		// Each story has a frame of its own on the docs page: an open dialog covers its page.
		parameters: { docs: { story: { inline: false, height: '320px' } } },
		args: { open: true, goOn: 'Discard and switch', onleave: fn() }
	});
</script>

<Story
	name="Asking"
	play={async ({ canvasElement, args }) => {
		// The dialog is portalled to the body, outside the story's own element.
		const body = within(canvasElement.ownerDocument.body);
		const asking = await body.findByRole('alertdialog', { name: 'Discard what you typed?' });
		await expect(asking).toHaveAccessibleDescription(
			'You typed something and did not send it. It belongs to this workspace, so it will be discarded if you go on.'
		);
		// Where focus starts (on Go back) is checked as it opens, in src/routes/(app)/workspaces.e2e.ts.

		await userEvent.click(within(asking).getByRole('button', { name: 'Discard and switch' }));
		await expect(args.onleave).toHaveBeenCalledOnce();
	}}
/>
