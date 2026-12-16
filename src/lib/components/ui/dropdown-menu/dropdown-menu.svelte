<!--
@component
A list of actions behind a button, for the ones that do not need to be on show. To choose a
value, use a Select; for rich content, use a Popover.
-->

<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: DropdownMenuPrimitive.RootProps = $props();
</script>

<DropdownMenuPrimitive.Root bind:open {...restProps} />
