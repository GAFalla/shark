<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	// A placeholder for one line of text. It takes the line height of the text around it, so inside
	// the element that will hold the text it is exactly as tall as the text. A <span>, so it can go
	// inside a paragraph.
	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLSpanElement>>> = $props();
</script>

<span
	bind:this={ref}
	data-slot="skeleton-text"
	class={cn('flex h-lh max-w-full items-center', className)}
	{...restProps}
>
	<span class="h-[0.75em] w-full animate-pulse rounded-md bg-border"></span>
</span>
