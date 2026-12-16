<!--
@component
Shows where a page sits and links to the pages above it. Use it when pages are nested more than
one level deep; the sidebar already shows the section.
-->

<script lang="ts">
	import type { WithElementRef } from '#lib/utils.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<nav
	bind:this={ref}
	data-slot="breadcrumb"
	aria-label={m.ui_breadcrumb_label()}
	class={cn(className)}
	{...restProps}
>
	{@render children?.()}
</nav>
