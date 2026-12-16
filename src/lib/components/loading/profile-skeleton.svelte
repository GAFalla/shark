<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { Skeleton, SkeletonText } from '#lib/components/ui/skeleton/index.js';

	// The placeholder for who or what a page is about: a large Avatar (`class="size-16"`) beside a
	// name in `text-subheading` and lines of `text-body`. "Profile" in the Skeletons story has the
	// content it stands in for, to copy.
	interface Props {
		/** How many lines there are under the name. */
		lines?: number;
	}
	let { lines = 1 }: Props = $props();

	// Uneven, as text is, and the same each time.
	const widths = ['w-1/4', 'w-1/3'];
</script>

<div class="flex items-center gap-4">
	<Avatar.Root class="size-16"><Skeleton class="size-full rounded-full" /></Avatar.Root>
	<div class="grid flex-1 gap-1">
		<p class="text-subheading"><SkeletonText class="w-1/2" /></p>
		{#each { length: lines }, line}
			<p class="text-body"><SkeletonText class={widths[line % widths.length]} /></p>
		{/each}
	</div>
</div>
