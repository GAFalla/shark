<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Kbd from '#lib/components/ui/kbd/index.js';

	const { Story } = defineMeta({
		title: 'UI/Kbd',
		component: Kbd.Root,
		tags: ['autodocs']
	});

	const keys = ['⌘', '⇧', '⌥', '⌃', 'Ctrl', 'Enter', 'Esc', 'K'];
</script>

<Story name="Keys">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-2">
			{#each keys as key (key)}
				<Kbd.Root>{key}</Kbd.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story
	name="Group"
	play={async ({ canvasElement }) => {
		const group = canvasElement.querySelector('[data-slot="kbd-group"]');
		await expect(group?.querySelectorAll('[data-slot="kbd"]')).toHaveLength(2);
	}}
>
	{#snippet template()}
		<p class="text-body text-muted-foreground">
			Press
			<Kbd.Group>
				<Kbd.Root>Ctrl</Kbd.Root>
				<span>+</span>
				<Kbd.Root>K</Kbd.Root>
			</Kbd.Group>
			to search.
		</p>
	{/snippet}
</Story>

<Story
	name="In a button"
	play={async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole('button', { name: /Save/ });
		await expect(getComputedStyle(button).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<Button variant="outline">
			Save <Kbd.Root data-icon="inline-end">⌘ S</Kbd.Root>
		</Button>
	{/snippet}
</Story>
