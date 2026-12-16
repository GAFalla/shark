<!--
@component
Asks several questions one at a time, with answers to pick or type, and lets people skip. For a
form people fill in at once, use Form fields on the page.

It is not one of the app's remote forms. It renders a `<form>` of its own and keeps the question
showing, the answers and their checks in its own state, so it takes no `form` fields, `enhance`
or `formValidation`, and the app's checks, toasts and handling of unsent drafts do not reach it.
It cannot send its answers with a remote `form` as it is: read them from the `FormData` in
`onSubmit`.
-->

<script lang="ts">
	import { Questionnaire as QuestionnairePrimitive } from '@shadcn-svelte/primitives/questionnaire';
	import { cn } from '#lib/utils.js';

	let {
		class: className,
		item = $bindable(undefined),
		ref = $bindable(null),
		...restProps
	}: QuestionnairePrimitive.RootProps = $props();
</script>

<QuestionnairePrimitive.Root
	bind:item
	bind:ref
	data-slot="questionnaire"
	class={cn('flex w-full min-w-0 flex-col gap-6', className)}
	{...restProps}
/>
