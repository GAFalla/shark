<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';

	const sizes = ['sm', 'default'] as const;

	const { Story } = defineMeta({
		title: 'UI/Switch',
		component: Switch,
		tags: ['autodocs'],
		argTypes: {
			size: { control: { type: 'select' }, options: sizes },
			disabled: { control: 'boolean' }
		}
	});
</script>

<Story
	name="Playground"
	args={{ size: 'default' }}
	play={async ({ canvasElement }) => {
		const toggle = within(canvasElement).getByRole('switch', { name: 'Dark mode' });
		await expect(toggle).not.toBeChecked();
		await userEvent.click(toggle);
		await expect(toggle).toBeChecked();
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(toggle).cursor).toBe('pointer');
	}}
>
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Switch id="playground" {...args} />
			<Label for="playground">Dark mode</Label>
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="grid gap-3">
			{#each sizes as size (size)}
				<div class="flex items-center gap-2">
					<Switch id="size-{size}" {size} checked />
					<Label for="size-{size}">Size {size}</Label>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Checked">
	{#snippet template()}
		<div class="flex items-center gap-2">
			<Switch id="checked" checked />
			<Label for="checked">Email notifications</Label>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid gap-3">
			<div class="flex items-center gap-2">
				<Switch id="disabled" disabled />
				<Label for="disabled">Not available on your plan</Label>
			</div>
			<div class="flex items-center gap-2">
				<Switch id="disabled-checked" checked disabled />
				<Label for="disabled-checked">Always on</Label>
			</div>
		</div>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field orientation="horizontal" data-invalid={true} class="w-80">
			<Field.Content>
				<Field.Label for="invalid">Share with everyone</Field.Label>
				<Field.Error id="invalid-error">Only owners may share a workspace's notes.</Field.Error>
			</Field.Content>
			<Switch id="invalid" aria-invalid="true" aria-describedby="invalid-error" />
		</Field.Field>
	{/snippet}
</Story>

<Story name="With description">
	{#snippet template()}
		<Field.Field orientation="horizontal" class="w-96">
			<Field.Content>
				<Field.Label for="described">Weekly summary</Field.Label>
				<Field.Description id="described-hint">
					An email every Monday with what changed in your workspace.
				</Field.Description>
			</Field.Content>
			<Switch id="described" aria-describedby="described-hint" />
		</Field.Field>
	{/snippet}
</Story>
