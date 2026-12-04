<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
	import { Button, type ButtonVariant, type ButtonSize } from '#lib/components/ui/button/index.js';

	// Renders the app's Button, so it looks like every other button. (The generated version
	// called buttonVariants, which the linter cannot type through a .svelte module.)

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		size = 'default',
		children,
		...restProps
	}: AlertDialogPrimitive.ActionProps & {
		variant?: ButtonVariant;
		size?: ButtonSize;
	} = $props();
</script>

<AlertDialogPrimitive.Action bind:ref data-slot="alert-dialog-action" {...restProps}>
	{#snippet child({ props })}
		<Button {variant} {size} class={className} {...props}>{@render children?.()}</Button>
	{/snippet}
</AlertDialogPrimitive.Action>
