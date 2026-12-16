<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import { Skeleton, SkeletonText } from '#lib/components/ui/skeleton/index.js';

	const { Story } = defineMeta({
		title: 'UI/Skeleton',
		component: Skeleton,
		tags: ['autodocs']
	});
</script>

<Story name="Lines">
	{#snippet template()}
		<div class="grid w-80 gap-2" role="status">
			<span class="sr-only">Loading</span>
			<Skeleton class="h-4 w-3/4" />
			<Skeleton class="h-4 w-full" />
			<Skeleton class="h-4 w-1/2" />
		</div>
	{/snippet}
</Story>

<!-- As tall as the text it stands in for, in any size. -->
<Story
	name="Text"
	play={async ({ canvasElement }) => {
		for (const pair of canvasElement.querySelectorAll('[data-pair]')) {
			const [placeholder, text] = [...pair.children].map((side) => side.clientHeight);
			await expect(placeholder).toBe(text);
		}
	}}
>
	{#snippet template()}
		<div class="grid w-80 gap-stack">
			{#each ['text-heading', 'text-subheading', 'text-body', 'text-caption'] as role (role)}
				<div class="grid grid-cols-2" data-pair>
					<p class={role} aria-hidden="true"><SkeletonText class="w-24" /></p>
					<p class={role}>One line</p>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>
