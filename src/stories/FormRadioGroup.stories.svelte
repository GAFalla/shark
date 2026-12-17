<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import FormRadioGroup from '#lib/components/forms/form-radio-group.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	const roles = [
		{ value: 'member', label: 'Member', description: 'Writes notes, and deletes their own.' },
		{
			value: 'admin',
			label: 'Admin',
			description: 'Also invites and removes people, and deletes any note.'
		}
	];

	const { Story } = defineMeta({
		title: 'Forms/Form radio group',
		component: FormRadioGroup,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('radiogroup', { name: 'Role' })).toBeVisible();
		const admin = canvas.getByRole('radio', { name: 'Admin' });
		await expect(admin).toHaveAccessibleDescription(
			'Also invites and removes people, and deletes any note.'
		);
		await expect(canvas.getByRole('radio', { name: 'Member' })).toBeChecked();
	}}
>
	{#snippet template()}
		<FormRadioGroup label="Role" name="role" options={roles} initial="member" class="max-w-sm" />
	{/snippet}
</Story>

<Story
	name="With an error"
	play={async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole('radiogroup', { name: 'Role' })
		).toHaveAccessibleDescription('Choose a role.');
	}}
>
	{#snippet template()}
		<FormRadioGroup
			label="Role"
			name="role"
			options={roles}
			initial="member"
			issues={[{ message: 'Choose a role.' }]}
			class="max-w-sm"
		/>
	{/snippet}
</Story>

<!-- A radio group keeps its choice in state of its own, which a form's reset does not reach. This
	one sends what is chosen, and goes back to the choice it opened with when its form is reset, as
	a form is once it is sent. -->
<Story
	name="Goes back with its form"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const form = canvasElement.querySelector('form');
		const admin = canvas.getByRole('radio', { name: 'Admin' });
		await userEvent.click(admin);
		await waitFor(() => expect(admin).toBeChecked());
		await expect(form && new FormData(form).get('role')).toBe('admin');

		await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
		await waitFor(() => expect(canvas.getByRole('radio', { name: 'Member' })).toBeChecked());
		await expect(form && new FormData(form).get('role')).toBe('member');
	}}
>
	{#snippet template()}
		<form class="grid max-w-sm gap-stack">
			<FormRadioGroup label="Role" name="role" options={roles} initial="member" />
			<Button type="reset" variant="outline" class="justify-self-start">Reset</Button>
		</form>
	{/snippet}
</Story>
