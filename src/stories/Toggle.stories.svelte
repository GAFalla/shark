<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import BoldIcon from '@lucide/svelte/icons/bold';
	import ItalicIcon from '@lucide/svelte/icons/italic';
	import { Toggle } from '#lib/components/ui/toggle/index.js';

	const variants = ['default', 'outline'] as const;
	const sizes = ['sm', 'default', 'lg'] as const;

	const { Story } = defineMeta({
		title: 'UI/Toggle',
		component: Toggle,
		tags: ['autodocs'],
		argTypes: {
			variant: { control: { type: 'select' }, options: variants },
			size: { control: { type: 'select' }, options: sizes },
			disabled: { control: 'boolean' }
		}
	});
</script>

<Story
	name="Playground"
	args={{ variant: 'default', size: 'default' }}
	play={async ({ canvasElement }) => {
		const toggle = within(canvasElement).getByRole('button', { name: 'Bold' });
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await userEvent.click(toggle);
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(toggle).cursor).toBe('pointer');
	}}
>
	{#snippet template(args)}
		<Toggle aria-label="Bold" {...args}>
			<BoldIcon />
		</Toggle>
	{/snippet}
</Story>

<Story name="Variants">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			{#each variants as variant (variant)}
				<Toggle {variant} aria-label="Italic, {variant}">
					<ItalicIcon />
				</Toggle>
				<Toggle {variant} pressed aria-label="Italic, {variant}, pressed">
					<ItalicIcon />
				</Toggle>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			{#each sizes as size (size)}
				<Toggle {size} variant="outline" aria-label="Bold, {size}">
					<BoldIcon />
				</Toggle>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="With text">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			<Toggle variant="outline">
				<ItalicIcon data-icon="inline-start" />
				Italic
			</Toggle>
			<Toggle>Show archived</Toggle>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			{#each variants as variant (variant)}
				<Toggle {variant} disabled aria-label="Bold, {variant}, disabled">
					<BoldIcon />
				</Toggle>
			{/each}
		</div>
	{/snippet}
</Story>
