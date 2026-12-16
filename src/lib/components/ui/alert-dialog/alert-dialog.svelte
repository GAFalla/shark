<!--
@component
Interrupts to ask about something that is hard to undo, and waits for an answer. Name the action
on its button, such as "Delete note". For a form, use an Action dialog; for a notice that needs
no answer, use an Alert.
-->

<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';

	let { open = $bindable(false), ...restProps }: AlertDialogPrimitive.RootProps = $props();
</script>

<AlertDialogPrimitive.Root bind:open {...restProps} />
