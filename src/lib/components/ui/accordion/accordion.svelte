<!--
@component
Stacked headings that each open a section of content, for pages people scan for one answer, such
as a list of questions. For a single section that opens, use Collapsible; for views that replace
each other, use Tabs.
-->

<script lang="ts">
	import { Accordion as AccordionPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		value = $bindable(),
		class: className,
		...restProps
	}: AccordionPrimitive.RootProps = $props();
</script>

<AccordionPrimitive.Root
	bind:ref
	bind:value={value as never}
	data-slot="accordion"
	class={cn('flex w-full flex-col', className)}
	{...restProps}
/>
