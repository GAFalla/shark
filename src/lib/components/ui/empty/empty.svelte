<!--
@component
Stands in for a list with nothing in it yet: an icon, a title, what will appear there and, if it
helps, a button to add the first. While data is still loading, use a skeleton in a Slow section
instead.
-->

<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="empty"
	class={cn(
		'flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-lg border-dashed p-12 text-center text-balance',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
