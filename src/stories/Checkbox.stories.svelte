<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Checkbox',
		component: Checkbox,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const checkbox = within(canvasElement).getByRole('checkbox', { name: 'Accept the terms' });
		await expect(checkbox).not.toBeChecked();
		await userEvent.click(checkbox);
		await expect(checkbox).toBeChecked();
		// Clicking the label toggles it too.
		await userEvent.click(within(canvasElement).getByText('Accept the terms'));
		await expect(checkbox).not.toBeChecked();
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(checkbox).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<div class="flex items-center gap-2">
			<Checkbox id="terms" />
			<Label for="terms">Accept the terms</Label>
		</div>
	{/snippet}
</Story>

<Story name="Checked">
	{#snippet template()}
		<div class="flex items-center gap-2">
			<Checkbox id="checked" checked />
			<Label for="checked">Email me a weekly summary</Label>
		</div>
	{/snippet}
</Story>

<!-- For a box that stands for a list, such as "Select all", when only some of the list is
	ticked. -->
<Story
	name="Indeterminate"
	play={async ({ canvasElement }) => {
		const checkbox = within(canvasElement).getByRole('checkbox', { name: 'Select all notes' });
		await expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
		await userEvent.click(checkbox);
		await expect(checkbox).toBeChecked();
	}}
>
	{#snippet template()}
		<div class="flex items-center gap-2">
			<Checkbox id="indeterminate" indeterminate />
			<Label for="indeterminate">Select all notes</Label>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid gap-3">
			<div class="flex items-center gap-2">
				<Checkbox id="disabled" disabled />
				<Label for="disabled">Not available on your plan</Label>
			</div>
			<div class="flex items-center gap-2">
				<Checkbox id="disabled-checked" checked disabled />
				<Label for="disabled-checked">Always on</Label>
			</div>
		</div>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field orientation="horizontal" data-invalid={true} class="w-72">
			<Checkbox id="invalid" aria-invalid="true" aria-describedby="invalid-error" />
			<Field.Content>
				<Field.Label for="invalid">Accept the terms</Field.Label>
				<Field.Error id="invalid-error">Accept the terms to go on.</Field.Error>
			</Field.Content>
		</Field.Field>
	{/snippet}
</Story>

<Story name="With description">
	{#snippet template()}
		<Field.Field orientation="horizontal" class="w-80">
			<Checkbox id="described" aria-describedby="described-hint" />
			<Field.Content>
				<Field.Label for="described">Notify me about invitations</Field.Label>
				<Field.Description id="described-hint">
					An email each time someone invites you to a workspace.
				</Field.Description>
			</Field.Content>
		</Field.Field>
	{/snippet}
</Story>
