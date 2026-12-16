<!--
@component
A search box over a list of actions or things to jump to, worked from the keyboard. Open it in a
dialog for the whole app. For choosing a value in a form, use a Select.
-->

<script lang="ts">
	import { Command as CommandPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	export type CommandRootApi = CommandPrimitive.Root;

	let {
		api = $bindable(null),
		ref = $bindable(null),
		value = $bindable(''),
		// The first option is highlighted as it appears, and bits-ui would scroll the page to it. A
		// list that opens with something chosen does scroll to that.
		disableInitialScroll = value === '',
		class: className,
		...restProps
	}: CommandPrimitive.RootProps & {
		api?: CommandRootApi | null;
	} = $props();
</script>

<CommandPrimitive.Root
	bind:this={api}
	bind:value
	bind:ref
	{disableInitialScroll}
	data-slot="command"
	class={cn(
		'flex size-full flex-col overflow-hidden rounded-xl! bg-popover p-1 text-popover-foreground',
		className
	)}
	{...restProps}
/>
