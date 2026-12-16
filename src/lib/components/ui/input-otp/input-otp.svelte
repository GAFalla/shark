<!--
@component
Boxes for a one-time code, one for each character, which can be pasted in one go. Only for codes
of a known length; for anything else, use an Input.
-->

<script lang="ts">
	import { PinInput as InputOTPPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		inputRef = $bindable(null),
		class: className,
		value = $bindable(''),
		...restProps
	}: InputOTPPrimitive.RootProps = $props();
</script>

<InputOTPPrimitive.Root
	bind:ref
	bind:inputRef
	bind:value
	data-slot="input-otp"
	spellcheck={false}
	class={cn(
		'cn-input-otp flex items-center has-disabled:opacity-50',
		'disabled:cursor-not-allowed',
		className
	)}
	{...restProps}
/>
