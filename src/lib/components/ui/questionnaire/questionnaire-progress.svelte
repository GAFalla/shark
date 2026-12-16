<script lang="ts">
	import { Questionnaire as QuestionnairePrimitive } from '@shadcn-svelte/primitives/questionnaire';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		child: childProp,
		'aria-label': ariaLabel = m.ui_questionnaire_progress_label(),
		...restProps
	}: QuestionnairePrimitive.ProgressProps = $props();
</script>

<QuestionnairePrimitive.Progress
	bind:ref
	data-slot="questionnaire-progress"
	class={cn(
		'min-h-[1lh] w-fit min-w-[14ch] text-xs font-medium text-muted-foreground tabular-nums',
		className
	)}
	{...restProps}
>
	<!-- The primitive's own English replaces text passed to it, so ours goes on after it. -->
	{#snippet child({ props, ...progress })}
		{const text = $derived(
			progress.total
				? m.ui_questionnaire_progress({ current: progress.current, total: progress.total })
				: undefined
		)}
		{const translated = $derived({ ...props, 'aria-label': ariaLabel, 'aria-valuetext': text })}
		{#if childProp}
			{@render childProp({ props: translated, ...progress })}
		{:else}
			<div {...translated}>
				{#if children}
					{@render children()}
				{:else}
					{text}
				{/if}
			</div>
		{/if}
	{/snippet}
</QuestionnairePrimitive.Progress>
