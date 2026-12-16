<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import FormSelect from '#lib/components/forms/form-select.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	const roles = [
		{ value: 'member', label: 'Member' },
		{ value: 'admin', label: 'Admin' }
	];

	const { Story } = defineMeta({
		title: 'Forms/Form select',
		component: FormSelect,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<FormSelect label="Role" name="role" options={roles} initial="member" class="w-36" />
	{/snippet}
</Story>

<Story name="With an error">
	{#snippet template()}
		<FormSelect
			label="Role"
			name="role"
			options={roles}
			initial="member"
			issues={[{ message: 'Choose a role.' }]}
			class="w-36"
		/>
	{/snippet}
</Story>

<!-- A Select keeps its choice in state of its own, which a form's reset does not reach. This one
	goes back to the choice it opened with when its form is reset, as a form is once it is sent. -->
<Story
	name="Goes back with its form"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const role = canvas.getByRole('combobox', { name: 'Role' });
		await userEvent.click(role);
		await userEvent.click(await screen.findByRole('option', { name: 'Admin' }));
		await waitFor(() => expect(role).toHaveTextContent('Admin'));
		// The page takes no clicks until the list has closed.
		await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
		await waitFor(() => expect(document.body).not.toHaveStyle({ pointerEvents: 'none' }));

		await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
		await waitFor(() => expect(role).toHaveTextContent('Member'));
	}}
>
	{#snippet template()}
		<form class="grid w-36 gap-stack">
			<FormSelect label="Role" name="role" options={roles} initial="member" />
			<Button type="reset" variant="outline">Reset</Button>
		</form>
	{/snippet}
</Story>
