<script lang="ts">
	import { RangeCalendar as RangeCalendarPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: RangeCalendarPrimitive.HeaderProps = $props();
</script>

<!-- A <div>, not bits-ui's <header>: a header is a landmark, and a month's caption is not one. -->
<RangeCalendarPrimitive.Header
	bind:ref
	class={cn(
		'flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium',
		className
	)}
	{...restProps}
>
	{#snippet child({ props })}
		<div {...props}>{@render children?.()}</div>
	{/snippet}
</RangeCalendarPrimitive.Header>
