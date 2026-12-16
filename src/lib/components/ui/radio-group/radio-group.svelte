<!--
@component
Picks exactly one of a few options, with all of them on show. For more than about five, use a
Form select; for yes or no, a Checkbox or Switch.
-->

<script lang="ts">
	import { RadioGroup as RadioGroupPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		value = $bindable(''),
		...restProps
	}: RadioGroupPrimitive.RootProps = $props();
</script>

<RadioGroupPrimitive.Root
	bind:ref
	bind:value
	data-slot="radio-group"
	class={cn('grid w-full gap-3', className)}
	{...restProps}
/>
