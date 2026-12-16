<!--
@component
Shows code, terminal output or a diff, with a copy button and optional line numbers. For a few
words of code within a sentence, use a `<code>` element; for keys to press, use Kbd.
-->

<script lang="ts">
	import {
		codeBlockVariants,
		type CodeBlockVariant,
		type CodeBlockSize
	} from './code-block-variants.js';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		size = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: CodeBlockVariant;
		size?: CodeBlockSize;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="code-block"
	data-variant={variant}
	data-size={size}
	class={cn(codeBlockVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
