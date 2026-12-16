<!--
@component
The balloon around what someone said in a conversation, with reactions and "Show more". It goes
inside a Message, which adds who said it and when.
-->

<script lang="ts">
	import { bubbleVariants, type BubbleVariant } from './bubble-variants.js';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		align = 'start',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: BubbleVariant;
		align?: 'start' | 'end';
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="bubble"
	data-variant={variant}
	data-align={align}
	class={cn(bubbleVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
