<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	const { Story } = defineMeta({
		title: 'Forms/Form field',
		component: FormField,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<FormField label="Email" class="w-72">
			{#snippet control(attributes)}
				<Input {...attributes} type="email" />
			{/snippet}
		</FormField>
	{/snippet}
</Story>

<Story
	name="With a hint"
	play={async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText('Password');
		await expect(input).toHaveAccessibleDescription('At least 8 characters.');
	}}
>
	{#snippet template()}
		<FormField label="Password" description="At least 8 characters." class="w-72">
			{#snippet control(attributes)}
				<Input {...attributes} type="password" />
			{/snippet}
		</FormField>
	{/snippet}
</Story>

<!-- A screen reader reads the hint and the error with the field. The error does not interrupt,
	because it changes as people type. -->
<Story
	name="Invalid"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const input = canvas.getByLabelText('Password');
		// The hint and the error are both read with the field…
		await expect(input).toHaveAccessibleDescription(
			'At least 8 characters. Use at least 8 characters.'
		);
		// …and the error does not interrupt as it changes.
		await expect(canvas.queryByRole('alert')).toBeNull();
	}}
>
	{#snippet template()}
		<FormField
			label="Password"
			description="At least 8 characters."
			issues={[{ message: 'Use at least 8 characters.' }]}
			class="w-72"
		>
			{#snippet control(attributes)}
				<Input {...attributes} type="password" value="short" aria-invalid="true" />
			{/snippet}
		</FormField>
	{/snippet}
</Story>

<Story name="Several errors">
	{#snippet template()}
		<FormField
			label="Name"
			issues={[{ message: 'Enter your name.' }, { message: 'Keep it to 100 characters or fewer.' }]}
			class="w-72"
		>
			{#snippet control(attributes)}
				<Input {...attributes} aria-invalid="true" />
			{/snippet}
		</FormField>
	{/snippet}
</Story>

<Story name="With something beside the label">
	{#snippet template()}
		<FormField label="Password" class="w-72">
			{#snippet aside()}
				<Button variant="link" size="sm" href="#forgot">Forgot password?</Button>
			{/snippet}
			{#snippet control(attributes)}
				<Input {...attributes} type="password" />
			{/snippet}
		</FormField>
	{/snippet}
</Story>
