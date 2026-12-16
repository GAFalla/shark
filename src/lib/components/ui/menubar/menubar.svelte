<!--
@component
A row of menus that is always on show, as in a desktop app, for an editor with many commands. For
one set of actions, use a Dropdown menu; to move between pages, use the sidebar.
-->

<script lang="ts">
	import { Menubar as MenubarPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: MenubarPrimitive.RootProps = $props();
</script>

<MenubarPrimitive.Root
	bind:ref
	data-slot="menubar"
	class={cn('flex h-9 items-center gap-1 rounded-md border p-1 shadow-xs', className)}
	{...restProps}
/>
