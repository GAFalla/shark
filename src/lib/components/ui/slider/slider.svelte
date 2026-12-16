<!--
@component
Picks a number, or a range, by dragging, where being roughly right is enough, such as volume. For
an exact number, use an Input.
-->

<script lang="ts">
	import { Slider as SliderPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		value = $bindable(),
		orientation = 'horizontal',
		class: className,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		thumbLabels,
		...restProps
	}: WithoutChildrenOrChild<SliderPrimitive.RootProps> & {
		/** A name for each thumb, in order, where they need different ones: "Minimum", "Maximum". */
		thumbLabels?: string[];
	} = $props();

	// What a screen reader announces is each thumb, so the slider's name goes on its thumbs.
	function thumbName(index: number) {
		const label = thumbLabels?.[index];
		return label === undefined
			? { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }
			: { 'aria-label': label };
	}
</script>

<!--
Discriminated Unions + Destructing (required for bindable) do not
get along, so we shut typescript up by casting `value` to `never`.
-->
<SliderPrimitive.Root
	bind:ref
	bind:value={value as never}
	data-slot="slider"
	{orientation}
	class={cn(
		'relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col',
		className
	)}
	{...restProps}
>
	{#snippet children({ thumbItems })}
		<span
			data-slot="slider-track"
			data-orientation={orientation}
			class={cn(
				'relative grow overflow-hidden rounded-full bg-muted data-horizontal:h-1.5 data-horizontal:w-full data-horizontal:w-full data-vertical:h-full data-vertical:h-full data-vertical:w-1.5'
			)}
		>
			<SliderPrimitive.Range
				data-slot="slider-range"
				class={cn('absolute bg-primary select-none data-horizontal:h-full data-vertical:w-full')}
			/>
		</span>
		{#each thumbItems as thumb (thumb.index)}
			<SliderPrimitive.Thumb
				data-slot="slider-thumb"
				index={thumb.index}
				{...thumbName(thumb.index)}
				class="block size-4 shrink-0 rounded-full border border-primary bg-background shadow-sm ring-ring/50 transition-[color,box-shadow] select-none hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50"
			/>
		{/each}
	{/snippet}
</SliderPrimitive.Root>
