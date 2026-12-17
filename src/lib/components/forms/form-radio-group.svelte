<!--
@component
A choice from a few options, as one field of a form, with what each one means under it. Use it
for up to about five options that need explaining, such as a role; for a longer list, or one whose
options explain themselves, use a Form select.
-->

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';

	// A choice from a few options, as one field of a form: `<FormRadioGroup name={role.as('select').name} … />`.
	//
	// Every option is in view, with what it means, which a list that opens cannot show. Like a
	// Select, a radio group keeps its choice in state of its own, sent under `name` by an input
	// nobody sees, which the form's reset does not reach: this one goes back to `initial` with its
	// form, as Form select does.

	type Props = {
		/** What the choice is about, read as the group's name. */
		label: string;
		/** The name the form sends the choice under: `fields.role.as('select').name`. */
		name: string;
		/** What is wrong with the field, from the remote form: `fields.role.issues()`. */
		issues?: readonly { message: string }[];
		/** The options, in the order to read them, each with what it means. */
		options: readonly { value: string; label: string; description?: string }[];
		/** The choice the form opens with, and goes back to when it is reset. */
		initial: string;
		class?: string;
	};

	let { label, name, issues, options, initial, class: className }: Props = $props();

	const uid = $props.id();
	const invalid = $derived(!!issues?.length);

	let chosen = $state(untrack(() => initial));

	const followReset: Attachment<HTMLElement> = (group) => {
		const form = group.closest('form');
		if (form === null) return;
		return on(form, 'reset', (event) => {
			// A reset can still be refused once this has run: formValidation keeps what was typed
			// while the form was being sent (src/lib/form-validation.svelte.ts). Then this stays too.
			void tick().then(() => {
				if (!event.defaultPrevented) chosen = initial;
			});
		});
	};
</script>

<Field.Set data-invalid={invalid} class={['gap-field', className]}>
	<Field.Legend id="{uid}-legend" variant="label" class="mb-0">{label}</Field.Legend>
	<RadioGroup.Root
		{name}
		bind:value={chosen}
		aria-labelledby="{uid}-legend"
		aria-describedby={invalid ? `${uid}-error` : undefined}
		aria-invalid={invalid || undefined}
		{@attach followReset}
	>
		{#each options as option (option.value)}
			<Field.Field orientation="horizontal">
				<RadioGroup.Item
					value={option.value}
					id="{uid}-{option.value}"
					aria-describedby={option.description ? `${uid}-${option.value}-description` : undefined}
				/>
				<Field.Content>
					<Field.Label for="{uid}-{option.value}">{option.label}</Field.Label>
					{#if option.description}
						<Field.Description id="{uid}-{option.value}-description" class="text-caption">
							{option.description}
						</Field.Description>
					{/if}
				</Field.Content>
			</Field.Field>
		{/each}
	</RadioGroup.Root>
	<!-- Not a live region, as in Form field: it changes as people choose. -->
	<Field.Error id="{uid}-error" role={undefined} class="text-body" errors={issues && [...issues]} />
</Field.Set>
