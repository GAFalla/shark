<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import { AspectRatio } from '#lib/components/ui/aspect-ratio/index.js';

	const { Story } = defineMeta({
		title: 'UI/Aspect ratio',
		component: AspectRatio,
		tags: ['autodocs']
	});

	const ratios = [
		{ label: '16 : 9', ratio: 16 / 9 },
		{ label: '4 : 3', ratio: 4 / 3 },
		{ label: '1 : 1', ratio: 1 }
	];
</script>

<Story
	name="Widescreen"
	play={async ({ canvasElement }) => {
		const box = within(canvasElement).getByText('16 : 9');
		const { width, height } = box.getBoundingClientRect();
		await expect(width / height).toBeCloseTo(16 / 9, 1);
	}}
>
	{#snippet template()}
		<div class="w-96">
			<AspectRatio ratio={16 / 9}>
				<div
					class="flex size-full items-center justify-center rounded-lg bg-muted text-body text-muted-foreground"
				>
					16 : 9
				</div>
			</AspectRatio>
		</div>
	{/snippet}
</Story>

<Story name="Ratios">
	{#snippet template()}
		<div class="grid w-72 gap-4">
			{#each ratios as { label, ratio } (label)}
				<AspectRatio {ratio}>
					<div
						class="flex size-full items-center justify-center rounded-lg bg-muted text-body text-muted-foreground"
					>
						{label}
					</div>
				</AspectRatio>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Portrait">
	{#snippet template()}
		<div class="w-40">
			<AspectRatio ratio={9 / 16}>
				<div
					class="flex size-full items-center justify-center rounded-lg bg-muted text-body text-muted-foreground"
				>
					9 : 16
				</div>
			</AspectRatio>
		</div>
	{/snippet}
</Story>
