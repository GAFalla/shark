<!--
@component
A file or picture attached to something, with its name, details, upload state and actions. For a
list of things that are not files, use Item.
-->

<script lang="ts">
	import {
		attachmentVariants,
		type AttachmentSize,
		type AttachmentOrientation,
		type AttachmentState
	} from './attachment-variants.js';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		state = 'done',
		size = 'default',
		orientation = 'horizontal',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		state?: AttachmentState;
		size?: AttachmentSize;
		orientation?: AttachmentOrientation;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="attachment"
	data-state={state}
	data-size={size}
	data-orientation={orientation}
	class={cn(attachmentVariants({ size, orientation }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
