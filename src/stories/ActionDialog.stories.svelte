<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
	import ActionDialog from '#lib/components/forms/action-dialog.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { createWorkspace } from '#lib/workspaces.remote.ts';
	import { createWorkspaceSchema } from '#lib/workspaces.schema.ts';

	const { Story } = defineMeta({
		title: 'Forms/Action dialog',
		component: ActionDialog,
		tags: ['autodocs'],
		// Each story has a frame of its own on the docs page: an open dialog covers its page.
		parameters: { docs: { story: { inline: false, height: '520px' } } }
	});

	const onsuccess = fn();
	const { name } = createWorkspace.fields;
</script>

{#snippet dialog()}
	<ActionDialog
		open
		form={createWorkspace}
		schema={createWorkspaceSchema}
		title="Create a workspace"
		description="A separate space with its own members and notes."
		submit="Create workspace"
		submitting="Creating…"
		failed="Could not create the workspace. Try again."
		{onsuccess}
	>
		<FormField label="Name" issues={name.issues()}>
			{#snippet control(attributes)}
				<Input {...attributes} autocomplete="off" {...name.as('text')} />
			{/snippet}
		</FormField>
	</ActionDialog>
{/snippet}

<Story
	name="Open"
	template={dialog}
	play={async () => {
		// The dialog is portalled to the body, outside the story's own element.
		const open = await screen.findByRole('dialog', { name: 'Create a workspace' });
		await expect(open).toHaveAccessibleDescription(
			'A separate space with its own members and notes.'
		);
		// The submit button stays enabled whatever the form holds.
		await expect(within(open).getByRole('button', { name: 'Create workspace' })).toBeEnabled();
		// The dialog fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(open).getByRole('button', { name: m.form_cancel() })).toBeVisible()
		);
	}}
/>

<Story
	name="Refused"
	template={dialog}
	play={async () => {
		const open = await screen.findByRole('dialog', { name: 'Create a workspace' });
		await userEvent.click(within(open).getByRole('button', { name: 'Create workspace' }));
		// It stays open, says what is wrong and takes them to the field.
		// The dialog may still be fading in, so wait for the message to show.
		const message = await within(open).findByText(m.workspace_name_required());
		await waitFor(() => expect(message).toBeVisible());
		await waitFor(() => expect(within(open).getByLabelText('Name')).toHaveFocus());
		await expect(onsuccess).not.toHaveBeenCalled();
	}}
/>

<!-- A remote form keeps what was typed for as long as the tab has the app loaded. Closing the
	dialog forgets it there too, so nothing typed, a password least of all, stays in memory. -->
<Story
	name="Closed"
	tags={['!autodocs']}
	template={dialog}
	play={async () => {
		const open = await screen.findByRole('dialog', { name: 'Create a workspace' });
		await waitFor(() => expect(within(open).getByLabelText('Name')).toBeVisible());
		await userEvent.type(within(open).getByLabelText('Name'), 'Side project');
		await expect(name.value()).toBe('Side project');

		await userEvent.click(within(open).getByRole('button', { name: m.form_cancel() }));
		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
		await expect(name.value()).toBeFalsy();
	}}
/>

<!-- For what cannot be undone, such as deleting an account: announced as an alert, not closed by a
	click outside it, and with a red button. -->
<Story
	name="Destructive"
	play={async () => {
		const open = await screen.findByRole('alertdialog', { name: 'Delete the workspace?' });
		await expect(within(open).getByRole('button', { name: 'Delete workspace' })).toHaveClass(
			'text-destructive'
		);
		await waitFor(() =>
			expect(within(open).getByRole('button', { name: m.form_cancel() })).toBeVisible()
		);
	}}
>
	{#snippet template()}
		<ActionDialog
			open
			destructive
			form={createWorkspace}
			schema={createWorkspaceSchema}
			title="Delete the workspace?"
			description="Type its name to confirm. Its notes and members go with it, and this cannot be undone."
			submit="Delete workspace"
			failed="Could not delete the workspace. Try again."
			{onsuccess}
		>
			<FormField label="Name" issues={name.issues()}>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="off" {...name.as('text')} />
				{/snippet}
			</FormField>
		</ActionDialog>
	{/snippet}
</Story>
