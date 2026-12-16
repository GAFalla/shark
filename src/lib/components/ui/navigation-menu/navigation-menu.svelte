<!--
@component
Links across the top of a website, with panels for the pages below each. For a public site:
signed-in pages use the sidebar.
-->

<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from 'bits-ui';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import NavigationMenuViewport from './navigation-menu-viewport.svelte';

	let {
		ref = $bindable(null),
		class: className,
		viewport = true,
		children,
		...restProps
	}: NavigationMenuPrimitive.RootProps & {
		viewport?: boolean;
	} = $props();
</script>

<NavigationMenuPrimitive.Root
	bind:ref
	data-slot="navigation-menu"
	aria-label={m.ui_navigation_menu_label()}
	data-viewport={viewport}
	class={cn(
		'group/navigation-menu relative flex max-w-max max-w-max flex-1 items-center justify-center',
		className
	)}
	{...restProps}
>
	{@render children?.()}
	{#if viewport}
		<NavigationMenuViewport />
	{/if}
</NavigationMenuPrimitive.Root>
