<!--
@component
A window over the page for a short task or some detail, which people can close at any time. For a
form, use an Action dialog, which is built on this; to confirm something hard to undo, use an
Alert dialog.
-->

<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: DialogPrimitive.RootProps = $props();
</script>

<DialogPrimitive.Root bind:open {...restProps} />
