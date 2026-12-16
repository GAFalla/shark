<!--
@component
The grey shapes a placeholder is built from. Do not use these on a page: use one of the
ready-made ones under Loading/Skeletons, inside a Slow section.
-->

<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLDivElement>>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="skeleton"
	class={cn('animate-pulse rounded-md bg-border', className)}
	{...restProps}
></div>
