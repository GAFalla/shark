<!--
@component
Panels side by side, or one above the other, with an edge people can drag, or move with the arrow
keys. For tools with a lot on show at once; most pages do not need it.
-->

<script lang="ts">
	import * as ResizablePrimitive from 'paneforge';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		this: paneGroup = $bindable(),
		class: className,
		...restProps
	}: ResizablePrimitive.PaneGroupProps & {
		this?: ResizablePrimitive.PaneGroup;
	} = $props();
</script>

<ResizablePrimitive.PaneGroup
	bind:ref
	bind:this={paneGroup}
	data-slot="resizable-pane-group"
	class={cn('flex h-full w-full data-[direction=vertical]:flex-col', className)}
	{...restProps}
/>
