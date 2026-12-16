<!--
@component
Actions for something, opened by a right click or a long press. People may never find it, so
offer every action somewhere visible too, such as in a Dropdown menu.
-->

<script lang="ts">
	import { ContextMenu as ContextMenuPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: ContextMenuPrimitive.RootProps = $props();
</script>

<ContextMenuPrimitive.Root bind:open {...restProps} />
