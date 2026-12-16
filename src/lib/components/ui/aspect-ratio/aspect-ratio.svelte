<!--
@component
Keeps its content at a fixed shape, such as 16:9, whatever its width. Use it for pictures and
video, so the page does not move as they load.
-->

<script lang="ts">
	import { AspectRatio as AspectRatioPrimitive } from 'bits-ui';

	let { ref = $bindable(null), ...restProps }: AspectRatioPrimitive.RootProps = $props();
</script>

<AspectRatioPrimitive.Root bind:ref data-slot="aspect-ratio" {...restProps} />
