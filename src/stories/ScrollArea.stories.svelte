<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';

	const { Story } = defineMeta({
		title: 'UI/Scroll area',
		component: ScrollArea,
		tags: ['autodocs']
	});

	const releases = Array.from({ length: 40 }, (_, i) => `v1.2.0-beta.${40 - i}`);

	const months = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	];

	function viewportOf(canvasElement: HTMLElement) {
		const viewport = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
		if (!viewport) throw new Error('No scroll area viewport');
		return viewport;
	}
</script>

<Story
	name="Vertical"
	play={async ({ canvasElement }) => {
		const viewport = viewportOf(canvasElement);
		await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
		// The area takes focus itself, so text alone can be scrolled with the keyboard.
		await userEvent.tab();
		await expect(viewport).toHaveFocus();
		viewport.scrollTop = viewport.scrollHeight;
		await expect(within(canvasElement).getByText('v1.2.0-beta.1')).toBeVisible();
	}}
>
	{#snippet template()}
		<ScrollArea class="h-72 w-48 rounded-md border border-border">
			<div class="p-4">
				<p class="mb-4 text-body font-medium">Releases</p>
				{#each releases as release, index (release)}
					{#if index > 0}
						<Separator class="my-2" />
					{/if}
					<p class="text-body">{release}</p>
				{/each}
			</div>
		</ScrollArea>
	{/snippet}
</Story>

<Story
	name="Horizontal"
	play={async ({ canvasElement }) => {
		const viewport = viewportOf(canvasElement);
		await expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth);
	}}
>
	{#snippet template()}
		<ScrollArea
			class="w-96 rounded-md border border-border whitespace-nowrap"
			orientation="horizontal"
		>
			<div class="flex w-max gap-4 p-4">
				{#each months as month (month)}
					<div
						class="flex h-24 w-32 shrink-0 items-center justify-center rounded-md bg-muted text-body font-medium"
					>
						{month}
					</div>
				{/each}
			</div>
		</ScrollArea>
	{/snippet}
</Story>

<Story name="Both directions">
	{#snippet template()}
		<ScrollArea class="h-72 w-96 rounded-md border border-border" orientation="both">
			<div class="grid w-max grid-cols-6 gap-4 p-4">
				{#each releases as release (release)}
					<div class="flex h-16 w-32 items-center justify-center rounded-md bg-muted text-caption">
						{release}
					</div>
				{/each}
			</div>
		</ScrollArea>
	{/snippet}
</Story>
