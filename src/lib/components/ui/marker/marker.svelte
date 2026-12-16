<!--
@component
A quiet line within a conversation that nobody said, such as the date, "Sam joined" or what is
happening now. For what someone said, use a Message.
-->

<script lang="ts">
	import { markerVariants, type MarkerVariant } from './marker-variants.js';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes, MouseEventHandler } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		child,
		children,
		onclick,
		disabled = false,
		...restProps
	}: WithElementRef<Omit<HTMLAttributes<HTMLElement>, 'onclick'>> & {
		variant?: MarkerVariant;
		/** Renders the marker as something else, such as a link. It is not given `onclick`. */
		child?: Snippet<[{ props: Record<string, unknown> }]>;
		/** Makes the whole marker a button. It may not hold links or buttons of its own then. */
		onclick?: MouseEventHandler<HTMLButtonElement>;
		/** Only for a marker with `onclick`. */
		disabled?: boolean;
	} = $props();

	const mergedProps = $derived({
		class: cn(markerVariants({ variant }), className),
		'data-slot': 'marker',
		'data-variant': variant,
		...restProps
	});
</script>

{#if child}
	{@render child({ props: mergedProps })}
{:else if onclick}
	<button bind:this={ref} type="button" {disabled} {onclick} {...mergedProps}>
		{@render children?.()}
	</button>
{:else}
	<div bind:this={ref} {...mergedProps}>
		{@render children?.()}
	</div>
{/if}
