<!--
@component
Moves through a long list a page at a time. Its parts are buttons; the `child` snippet turns them
into links, which let people share a page of the list and go back to it.
-->

<script lang="ts">
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		count = 0,
		perPage = 10,
		page = $bindable(1),
		siblingCount = 1,
		...restProps
	}: PaginationPrimitive.RootProps = $props();
</script>

<PaginationPrimitive.Root
	bind:ref
	bind:page
	role="navigation"
	aria-label={m.ui_pagination_label()}
	data-slot="pagination"
	{count}
	{perPage}
	{siblingCount}
	class={cn('mx-auto flex w-full justify-center', className)}
	{...restProps}
/>
