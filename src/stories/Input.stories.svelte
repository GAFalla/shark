<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Input',
		component: Input,
		tags: ['autodocs']
	});
</script>

<Story
	name="With label"
	play={async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText('Email');
		await userEvent.type(input, 'ada@example.com');
		await expect(input).toHaveValue('ada@example.com');
	}}
>
	{#snippet template()}
		<div class="grid w-72 gap-field">
			<Label for="email">Email</Label>
			<Input id="email" type="email" placeholder="you@example.com" />
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid w-72 gap-field">
			<Label for="disabled">Email</Label>
			<Input id="disabled" type="email" value="ada@example.com" disabled />
		</div>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<div class="grid w-72 gap-field">
			<Label for="invalid">Email</Label>
			<Input id="invalid" type="email" value="not-an-email" aria-invalid="true" />
			<p class="text-body text-destructive">Enter an email address in the form name@example.com.</p>
		</div>
	{/snippet}
</Story>

<Story name="File">
	{#snippet template()}
		<div class="grid w-72 gap-field">
			<Label for="file">Attachment</Label>
			<Input id="file" type="file" />
		</div>
	{/snippet}
</Story>
