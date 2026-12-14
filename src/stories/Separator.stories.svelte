<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import { Separator } from '#lib/components/ui/separator/index.js';

	const { Story } = defineMeta({
		title: 'UI/Separator',
		component: Separator,
		tags: ['autodocs']
	});

	const settings = [
		{ term: 'Plan', value: 'Team' },
		{ term: 'Members', value: '12' },
		{ term: 'Renews', value: '1 March' }
	];
</script>

<Story
	name="Horizontal"
	play={async ({ canvasElement }) => {
		const separator = within(canvasElement).getByRole('separator');
		await expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-4">
			<div class="flex flex-col gap-1">
				<p class="text-body font-medium">Workspace settings</p>
				<p class="text-body text-muted-foreground">Who can see and change this workspace.</p>
			</div>
			<Separator />
			<p class="text-body">Owners and admins can invite people and change their roles.</p>
		</div>
	{/snippet}
</Story>

<Story
	name="Vertical"
	play={async ({ canvasElement }) => {
		const separators = within(canvasElement).getAllByRole('separator');
		await expect(separators).toHaveLength(2);
		for (const separator of separators) {
			await expect(separator).toHaveAttribute('aria-orientation', 'vertical');
		}
	}}
>
	{#snippet template()}
		<div class="flex h-6 items-center gap-4 text-body">
			<span>Notes</span>
			<Separator orientation="vertical" />
			<span>Members</span>
			<Separator orientation="vertical" />
			<span>Activity</span>
		</div>
	{/snippet}
</Story>

<Story name="In a list">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-2 text-body">
			{#each settings as setting, index (setting.term)}
				{#if index > 0}
					<Separator />
				{/if}
				<dl class="flex items-center justify-between">
					<dt>{setting.term}</dt>
					<dd class="text-muted-foreground">{setting.value}</dd>
				</dl>
			{/each}
		</div>
	{/snippet}
</Story>
