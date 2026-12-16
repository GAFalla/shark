<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, userEvent, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';

	const variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
	const sizes = ['xs', 'sm', 'default', 'lg'] as const;

	const { Story } = defineMeta({
		title: 'UI/Button',
		component: Button,
		tags: ['autodocs'],
		argTypes: {
			variant: { control: { type: 'select' }, options: variants },
			size: { control: { type: 'select' }, options: sizes },
			disabled: { control: 'boolean' }
		},
		args: { onclick: fn() }
	});
</script>

<Story
	name="Playground"
	args={{ variant: 'default', size: 'default' }}
	play={async ({ canvasElement, args }) => {
		const button = within(canvasElement).getByRole('button', { name: 'Button' });
		await userEvent.click(button);
		await expect(args.onclick).toHaveBeenCalledOnce();
		// Clickable things show the pointing hand, buttons as well as links (src/routes/layout.css).
		await expect(getComputedStyle(button).cursor).toBe('pointer');
	}}
>
	{#snippet template(args)}
		<Button {...args}>Button</Button>
	{/snippet}
</Story>

<Story name="Variants">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			{#each variants as variant (variant)}
				<Button {variant}>{variant}</Button>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			{#each sizes as size (size)}
				<Button {size}>{size}</Button>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-3">
			{#each variants as variant (variant)}
				<Button {variant} disabled>{variant}</Button>
			{/each}
		</div>
	{/snippet}
</Story>

<!-- For going to another page. With `href` it is a real link, so it can be opened in a new tab
	and a screen reader calls it a link. -->
<Story name="As link">
	{#snippet template()}
		<Button href="https://svelte.dev" variant="outline">Opens svelte.dev</Button>
	{/snippet}
</Story>
