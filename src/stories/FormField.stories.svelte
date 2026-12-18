<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import LeavingAField from './forms/LeavingAField.svelte';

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
		// …it is marked invalid…
		await expect(input).toHaveAttribute('aria-invalid', 'true');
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
				<Input {...attributes} type="password" value="short" />
			{/snippet}
		</FormField>
	{/snippet}
</Story>

<!-- An error that appears as they leave a field is read out once, since they are already in the
	next field and would not know. While they type in the field, nothing is said: they hear the
	error when they come back to it. -->
<Story
	name="Read out as it is left"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const announced = canvas.getByTestId('announced');
		await userEvent.click(canvas.getByLabelText('Email'));
		await userEvent.keyboard('ada');
		await userEvent.tab();
		await waitFor(() =>
			expect(announced).toHaveTextContent('Enter an email address in the form name@example.com.')
		);

		// Fixed, then wrong again while they type: said beside the field, not read out.
		announced.textContent = '';
		await userEvent.click(canvas.getByLabelText('Email'));
		await userEvent.keyboard('@');
		await waitFor(() => expect(canvas.getByLabelText('Email')).not.toHaveAttribute('aria-invalid'));
		await userEvent.keyboard('{Backspace}');
		await waitFor(() =>
			expect(canvas.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
		);
		await new Promise((resolve) => setTimeout(resolve, 300));
		await expect(announced).toHaveTextContent('');
	}}
>
	{#snippet template()}<LeavingAField />{/snippet}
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
