<!--
@component
A panel over the side of the page, for detail or settings people want while keeping their place.
For a short task, use a Dialog; for a panel to drag away on a touch screen, use a Drawer.
-->

<script lang="ts">
	import { Dialog as SheetPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: SheetPrimitive.RootProps = $props();
</script>

<SheetPrimitive.Root bind:open {...restProps} />
