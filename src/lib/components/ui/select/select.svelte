<!--
@component
Picks one option from a list behind a button. In a form, use a Form select, which is built on
this and empties with its form. For up to about five options, a Radio group shows them all; for
actions, use a Dropdown menu.
-->

<script lang="ts">
	import { Select as SelectPrimitive } from 'bits-ui';

	let {
		open = $bindable(false),
		value = $bindable(),
		...restProps
	}: SelectPrimitive.RootProps = $props();
</script>

<SelectPrimitive.Root bind:open bind:value={value as never} {...restProps} />
