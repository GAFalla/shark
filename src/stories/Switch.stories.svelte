<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';

	// An on/off setting that takes effect at once, such as staff mode in the app shell. Always
	// give it a label.
	const { Story } = defineMeta({
		title: 'UI/Switch',
		component: Switch,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const control = within(canvasElement).getByRole('switch', { name: 'Staff area' });
		await expect(control).toHaveAttribute('aria-checked', 'false');
		await expect(getComputedStyle(control).cursor).toBe('pointer');
		// Its label turns it on too.
		await userEvent.click(within(canvasElement).getByText('Staff area'));
		await expect(control).toHaveAttribute('aria-checked', 'true');
	}}
>
	{#snippet template()}
		<div class="flex items-center gap-2">
			<Label for="default">Staff area</Label>
			<Switch id="default" />
		</div>
	{/snippet}
</Story>

<Story name="On">
	{#snippet template()}
		<div class="flex items-center gap-2">
			<Label for="on">Staff area</Label>
			<Switch id="on" checked />
		</div>
	{/snippet}
</Story>

<Story name="Small">
	{#snippet template()}
		<div class="grid gap-3">
			<div class="flex items-center gap-2">
				<Label for="small-off">Off</Label>
				<Switch id="small-off" size="sm" />
			</div>
			<div class="flex items-center gap-2">
				<Label for="small-on">On</Label>
				<Switch id="small-on" size="sm" checked />
			</div>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid gap-3">
			<div class="flex items-center gap-2">
				<Label for="disabled-off">Off</Label>
				<Switch id="disabled-off" disabled />
			</div>
			<div class="flex items-center gap-2">
				<Label for="disabled-on">On</Label>
				<Switch id="disabled-on" disabled checked />
			</div>
		</div>
	{/snippet}
</Story>
