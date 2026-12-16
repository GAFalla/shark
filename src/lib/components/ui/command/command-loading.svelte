<script lang="ts">
	import { Command as CommandPrimitive } from 'bits-ui';
	import { m } from '#lib/paraglide/messages.js';

	let {
		ref = $bindable(null),
		children,
		child: childProp,
		'aria-label': ariaLabel = m.loading(),
		...restProps
	}: CommandPrimitive.LoadingProps = $props();
</script>

<CommandPrimitive.Loading bind:ref {...restProps}>
	<!-- bits-ui's own English label replaces one passed to it, so ours goes on after it. -->
	{#snippet child({ props })}
		{#if childProp}
			{@render childProp({ props: { ...props, 'aria-label': ariaLabel } })}
		{:else}
			<div {...props} aria-label={ariaLabel}>{@render children?.()}</div>
		{/if}
	{/snippet}
</CommandPrimitive.Loading>
