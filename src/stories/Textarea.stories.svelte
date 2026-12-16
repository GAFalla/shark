<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';

	const { Story } = defineMeta({
		title: 'UI/Textarea',
		component: Textarea,
		tags: ['autodocs']
	});
</script>

<Story
	name="With label"
	play={async ({ canvasElement }) => {
		const textarea = within(canvasElement).getByLabelText('Note');
		await userEvent.type(textarea, 'Buy milk.{enter}Call the bank.');
		await expect(textarea).toHaveValue('Buy milk.\nCall the bank.');
	}}
>
	{#snippet template()}
		<div class="grid w-80 gap-field">
			<Label for="note">Note</Label>
			<Textarea id="note" placeholder="Write something to remember" />
		</div>
	{/snippet}
</Story>

<Story name="With description">
	{#snippet template()}
		<Field.Field class="w-80">
			<Field.Label for="described">About you</Field.Label>
			<Textarea id="described" aria-describedby="described-hint" />
			<Field.Description id="described-hint">
				Shown to others in your workspace. Keep it short.
			</Field.Description>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid w-80 gap-field">
			<Label for="disabled">Note</Label>
			<Textarea id="disabled" value="Only the author can change this note." disabled />
		</div>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field data-invalid={true} class="w-80">
			<Field.Label for="invalid">Note</Field.Label>
			<Textarea id="invalid" aria-invalid="true" aria-describedby="invalid-error" />
			<Field.Error id="invalid-error">Write something first.</Field.Error>
		</Field.Field>
	{/snippet}
</Story>
