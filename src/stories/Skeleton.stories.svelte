<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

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
