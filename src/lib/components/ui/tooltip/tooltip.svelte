<!--
@component
A word or two about a control, shown when the pointer rests on it or it has focus, such as the
name of an icon button. Touch screens may never show it, so never put anything there that is
needed. For more than a few words, use a Popover.
-->

<script lang="ts" generics="T = never">
	import { Tooltip as TooltipPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: TooltipPrimitive.RootProps<T> = $props();
</script>

<TooltipPrimitive.Root bind:open {...restProps} />
