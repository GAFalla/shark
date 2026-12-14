<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import { Slider } from '#lib/components/ui/slider/index.js';

	const { Story } = defineMeta({
		title: 'UI/Slider',
		component: Slider,
		tags: ['autodocs']
	});
</script>

<script lang="ts">
	let volume = $state(40);
	let price = $state([20, 80]);
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		// The slider's name goes on its thumb, which is what a screen reader announces.
		const thumb = within(canvasElement).getByRole('slider', { name: 'Volume' });
		await expect(thumb).toHaveAttribute('aria-valuenow', '40');
		thumb.focus();
		await userEvent.keyboard('{ArrowRight}');
		await expect(thumb).toHaveAttribute('aria-valuenow', '41');
		await expect(within(canvasElement).getByText('41%')).toBeInTheDocument();
	}}
>
	{#snippet template()}
		<div class="grid w-72 gap-3">
			<div class="flex items-center justify-between gap-2 text-body">
				<span id="volume-label">Volume</span>
				<span class="text-muted-foreground">{volume}%</span>
			</div>
			<Slider type="single" bind:value={volume} max={100} step={1} aria-labelledby="volume-label" />
		</div>
	{/snippet}
</Story>

<Story name="Range">
	{#snippet template()}
		<div class="grid w-72 gap-3">
			<div class="flex items-center justify-between gap-2 text-body">
				<span id="price-label">Price</span>
				<span class="text-muted-foreground">{price[0]} to {price[1]}</span>
			</div>
			<!-- Each thumb of a range needs its own name. -->
			<Slider
				type="multiple"
				bind:value={price}
				max={100}
				step={5}
				thumbLabels={['Lowest price', 'Highest price']}
			/>
		</div>
	{/snippet}
</Story>

<Story name="Multiple thumbs">
	{#snippet template()}
		<Slider
			type="multiple"
			value={[10, 20, 70]}
			max={100}
			step={10}
			thumbLabels={['Low', 'Middle', 'High']}
			class="w-72"
		/>
	{/snippet}
</Story>

<Story name="Vertical">
	{#snippet template()}
		<div class="flex h-40 gap-6">
			<Slider type="single" value={50} max={100} orientation="vertical" aria-label="Bass" />
			<Slider
				type="multiple"
				value={[25, 75]}
				max={100}
				orientation="vertical"
				thumbLabels={['Lowest note', 'Highest note']}
			/>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<Slider type="single" value={50} max={100} disabled aria-label="Balance" class="w-72" />
	{/snippet}
</Story>
