<!--
@component
Rich content that opens beside the button pressed, such as a calendar or a few settings. For a
list of actions, use a Dropdown menu; for a word or two of help, a Tooltip; for a longer task, a
Dialog.
-->

<script lang="ts">
	import { Popover as PopoverPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: PopoverPrimitive.RootProps = $props();
</script>

<PopoverPrimitive.Root bind:open {...restProps} />
