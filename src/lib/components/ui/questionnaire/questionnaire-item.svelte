<script lang="ts">
	import { Questionnaire as QuestionnairePrimitive } from '@shadcn-svelte/primitives/questionnaire';
	import { cn } from '#lib/utils.js';
	import { setQuestionnaireItemContext } from './questionnaire-context.js';

	let {
		ref = $bindable(null),
		class: className,
		required = false,
		...restProps
	}: QuestionnairePrimitive.ItemProps = $props();

	setQuestionnaireItemContext({
		get required() {
			return required;
		}
	});
</script>

<QuestionnairePrimitive.Item
	bind:ref
	data-slot="questionnaire-item"
	{required}
	class={cn('flex min-w-0 flex-col gap-5 border-0 p-0 outline-none', className)}
	{...restProps}
/>
