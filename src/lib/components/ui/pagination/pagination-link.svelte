<script lang="ts">
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import { buttonVariants, type ButtonSize } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	let {
		ref = $bindable(null),
		class: className,
		size = 'icon',
		isActive,
		page,
		children,
		child: childProp,
		'aria-label': ariaLabelProp,
		...restProps
	}: PaginationPrimitive.PageProps & {
		size?: ButtonSize;
		isActive: boolean;
	} = $props();

	const ariaLabel = $derived(ariaLabelProp ?? m.ui_pagination_page_label({ page: page.value }));
</script>

{#snippet Fallback()}
	{page.value}
{/snippet}

<PaginationPrimitive.Page
	bind:ref
	{page}
	aria-current={isActive ? 'page' : undefined}
	data-slot="pagination-link"
	data-active={isActive}
	data-size={size}
	class={cn(buttonVariants({ size, variant: isActive ? 'outline' : 'ghost' }), '', className)}
	{...restProps}
>
	<!-- bits-ui's own English label replaces one passed to it, so ours goes on after it. -->
	{#snippet child({ props })}
		{#if childProp}
			{@render childProp({ props: { ...props, 'aria-label': ariaLabel } })}
		{:else}
			<button {...props} aria-label={ariaLabel}>
				{#if children}
					{@render children()}
				{:else}
					{@render Fallback()}
				{/if}
			</button>
		{/if}
	{/snippet}
</PaginationPrimitive.Page>
