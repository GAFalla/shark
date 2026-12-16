<script lang="ts">
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import { buttonVariants } from '../button/index.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: PaginationPrimitive.NextButtonProps = $props();
</script>

{#snippet Fallback()}
	<span>{m.ui_pagination_next()}</span>
	<ChevronRightIcon class={cn('cn-rtl-flip size-4', className)} />
{/snippet}

<PaginationPrimitive.NextButton
	bind:ref
	aria-label={m.ui_pagination_next_label()}
	class={cn(buttonVariants({ variant: 'ghost' }), 'pr-2!', className)}
	{...restProps}
>
	{#if children}
		{@render children?.()}
	{:else}
		{@render Fallback()}
	{/if}
</PaginationPrimitive.NextButton>
