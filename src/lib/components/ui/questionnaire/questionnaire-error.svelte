<script lang="ts">
	import { Questionnaire as QuestionnairePrimitive } from '@shadcn-svelte/primitives/questionnaire';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import { getQuestionnaireItemContext } from './questionnaire-context.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: QuestionnairePrimitive.ErrorProps = $props();

	const item = getQuestionnaireItemContext();
</script>

<QuestionnairePrimitive.Error
	bind:ref
	data-slot="questionnaire-error"
	class={cn('text-sm text-destructive', className)}
	{...restProps}
>
	{#if children}
		{@render children()}
	{:else if item.required}
		{m.ui_questionnaire_error_required()}
	{:else}
		{m.ui_questionnaire_error_optional()}
	{/if}
</QuestionnairePrimitive.Error>
