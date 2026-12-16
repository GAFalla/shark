<!--
@component
Lays out a label, control, hint and errors, and groups related fields. In the app's forms, use a
Form field, which is built on this and links the parts for screen readers; use this one for
checkboxes, switches and groups.
-->

<script lang="ts">
	import { fieldVariants, type FieldOrientation } from './field-variants.js';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		orientation = 'vertical',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		orientation?: FieldOrientation;
	} = $props();
</script>

<div
	bind:this={ref}
	role="group"
	data-slot="field"
	data-orientation={orientation}
	class={cn(fieldVariants({ orientation }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
