<!--
@component
A notice that stays on the page, about the page or something on it. Give it `role="status"`
unless it is urgent. For the result of an action, use a Toast; for a question that must be
answered, use an Alert dialog.
-->

<script lang="ts">
	import { alertVariants, type AlertVariant } from './alert-variants.js';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: AlertVariant;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="alert"
	role="alert"
	class={cn(alertVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
