<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes, MouseEventHandler } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		child,
		children,
		onclick,
		disabled = false,
		...restProps
	}: WithElementRef<Omit<HTMLAttributes<HTMLElement>, 'onclick'>> & {
		/** Renders the bubble as something else, such as a link. It is not given `onclick`. */
		child?: Snippet<[{ props: Record<string, unknown> }]>;
		/** Makes the whole bubble a button. It may not hold links or buttons of its own then. */
		onclick?: MouseEventHandler<HTMLButtonElement>;
		/** Only for a bubble with `onclick`. */
		disabled?: boolean;
	} = $props();

	const mergedProps = $derived({
		class: cn(
			'rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed [button,a]:outline-none [button,a]:focus-visible:border-ring [button,a]:focus-visible:ring-3 [button,a]:focus-visible:ring-ring/50 group-data-[align=end]/bubble:self-end w-fit max-w-full min-w-0 overflow-hidden wrap-break-word [button]:text-left [button,a]:transition-colors [button]:disabled:pointer-events-none [button]:disabled:opacity-50',
			className
		),
		'data-slot': 'bubble-content',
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
