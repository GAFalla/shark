<!--
@component
A preview of what is behind a link, shown when the pointer rests on it. Touch screens have no
hover, so never put anything there that is needed. For something opened with a click, use a
Popover; for a word or two, a Tooltip.
-->

<script lang="ts">
	import { LinkPreview as HoverCardPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: HoverCardPrimitive.RootProps = $props();
</script>

<HoverCardPrimitive.Root bind:open {...restProps} />
