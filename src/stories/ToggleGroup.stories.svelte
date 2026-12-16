<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import AlignCenterIcon from '@lucide/svelte/icons/align-center';
	import AlignLeftIcon from '@lucide/svelte/icons/align-left';
	import AlignRightIcon from '@lucide/svelte/icons/align-right';
	import BoldIcon from '@lucide/svelte/icons/bold';
	import ItalicIcon from '@lucide/svelte/icons/italic';
	import UnderlineIcon from '@lucide/svelte/icons/underline';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';

	const variants = ['default', 'outline'] as const;
	const sizes = ['sm', 'default', 'lg'] as const;
	const views = [
		{ value: 'list', label: 'List' },
		{ value: 'board', label: 'Board' },
		{ value: 'calendar', label: 'Calendar' }
	];

	const { Story } = defineMeta({
		title: 'UI/Toggle group',
		component: ToggleGroup.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Single"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const left = canvas.getByRole('radio', { name: 'Align left' });
		const centre = canvas.getByRole('radio', { name: 'Align centre' });
		await expect(left).toBeChecked();
		await userEvent.click(centre);
		await expect(centre).toBeChecked();
		await expect(left).not.toBeChecked();
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(centre).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<ToggleGroup.Root type="single" value="left" aria-label="Alignment">
			<ToggleGroup.Item value="left" aria-label="Align left"><AlignLeftIcon /></ToggleGroup.Item>
			<ToggleGroup.Item value="center" aria-label="Align centre">
				<AlignCenterIcon />
			</ToggleGroup.Item>
			<ToggleGroup.Item value="right" aria-label="Align right"><AlignRightIcon /></ToggleGroup.Item>
		</ToggleGroup.Root>
	{/snippet}
</Story>

<Story
	name="Multiple"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const bold = canvas.getByRole('button', { name: 'Bold' });
		const italic = canvas.getByRole('button', { name: 'Italic' });
		await expect(bold).toHaveAttribute('aria-pressed', 'true');
		await userEvent.click(italic);
		await expect(italic).toHaveAttribute('aria-pressed', 'true');
		await expect(bold).toHaveAttribute('aria-pressed', 'true');
		await userEvent.click(bold);
		await expect(bold).toHaveAttribute('aria-pressed', 'false');
		await expect(getComputedStyle(italic).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<ToggleGroup.Root type="multiple" value={['bold']} aria-label="Text style">
			<ToggleGroup.Item value="bold" aria-label="Bold"><BoldIcon /></ToggleGroup.Item>
			<ToggleGroup.Item value="italic" aria-label="Italic"><ItalicIcon /></ToggleGroup.Item>
			<ToggleGroup.Item value="underline" aria-label="Underline">
				<UnderlineIcon />
			</ToggleGroup.Item>
		</ToggleGroup.Root>
	{/snippet}
</Story>

<Story name="Variants">
	{#snippet template()}
		<div class="grid gap-4">
			{#each variants as variant (variant)}
				<ToggleGroup.Root type="single" {variant} value="list" aria-label="View, {variant}">
					{#each views as view (view.value)}
						<ToggleGroup.Item value={view.value}>{view.label}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="grid gap-4">
			{#each sizes as size (size)}
				<ToggleGroup.Root
					type="multiple"
					variant="outline"
					{size}
					value={['bold']}
					aria-label="Text style, {size}"
				>
					<ToggleGroup.Item value="bold" aria-label="Bold"><BoldIcon /></ToggleGroup.Item>
					<ToggleGroup.Item value="italic" aria-label="Italic"><ItalicIcon /></ToggleGroup.Item>
					<ToggleGroup.Item value="underline" aria-label="Underline">
						<UnderlineIcon />
					</ToggleGroup.Item>
				</ToggleGroup.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Spacing">
	{#snippet template()}
		<ToggleGroup.Root
			type="single"
			variant="outline"
			size="sm"
			spacing={2}
			value="board"
			aria-label="View"
		>
			{#each views as view (view.value)}
				<ToggleGroup.Item value={view.value}>{view.label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
	{/snippet}
</Story>

<Story name="Vertical">
	{#snippet template()}
		<div class="flex gap-6">
			<ToggleGroup.Root
				type="multiple"
				orientation="vertical"
				variant="outline"
				value={['bold', 'italic']}
				aria-label="Text style, joined"
			>
				<ToggleGroup.Item value="bold" aria-label="Bold"><BoldIcon /></ToggleGroup.Item>
				<ToggleGroup.Item value="italic" aria-label="Italic"><ItalicIcon /></ToggleGroup.Item>
				<ToggleGroup.Item value="underline" aria-label="Underline">
					<UnderlineIcon />
				</ToggleGroup.Item>
			</ToggleGroup.Root>
			<ToggleGroup.Root
				type="multiple"
				orientation="vertical"
				spacing={1}
				value={['bold']}
				aria-label="Text style, spaced"
			>
				<ToggleGroup.Item value="bold" aria-label="Bold"><BoldIcon /></ToggleGroup.Item>
				<ToggleGroup.Item value="italic" aria-label="Italic"><ItalicIcon /></ToggleGroup.Item>
				<ToggleGroup.Item value="underline" aria-label="Underline">
					<UnderlineIcon />
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid gap-4">
			<ToggleGroup.Root type="single" variant="outline" value="list" disabled aria-label="View">
				{#each views as view (view.value)}
					<ToggleGroup.Item value={view.value}>{view.label}</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
			<ToggleGroup.Root type="single" variant="outline" value="list" aria-label="View, no calendar">
				{#each views as view (view.value)}
					<ToggleGroup.Item value={view.value} disabled={view.value === 'calendar'}>
						{view.label}
					</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
		</div>
	{/snippet}
</Story>
