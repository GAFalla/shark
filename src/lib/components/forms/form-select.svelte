<!--
@component
A choice from a list, as one field of a form. Use it instead of a bare Select, which keeps the
last choice after its form has been sent and emptied.
-->

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import * as Select from '#lib/components/ui/select/index.js';
	import FormField from './form-field.svelte';

	// A choice from a list, as one field of a form: `<FormSelect name={role.as('select').name} … />`.
	//
	// A Select keeps its choice in state of its own, with an input nobody sees to send it under
	// `name`. Resetting the form does not reach that state, so used bare in a form it would keep
	// the last choice after the form had been sent and emptied. This one goes back to `initial`
	// with its form. src/validation-rules.db.spec.ts fails on a bare Select in a form.

	type Props = {
		label: string;
		/** The name the form sends the choice under: `fields.role.as('select').name`. */
		name: string;
		/** What is wrong with the field, from the remote form: `fields.role.issues()`. */
		issues?: readonly { message: string }[];
		options: readonly { value: string; label: string }[];
		/** The choice the form opens with, and goes back to when it is reset. */
		initial: string;
		class?: string;
	};

	let { label, name, issues, options, initial, class: className }: Props = $props();

	let chosen = $state(untrack(() => initial));
	const chosenLabel = $derived(options.find((option) => option.value === chosen)?.label);

	const followReset: Attachment<HTMLElement> = (trigger) => {
		const form = trigger.closest('form');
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

<FormField {label} {issues} class={className}>
	{#snippet control(attributes)}
		<Select.Root type="single" {name} bind:value={chosen}>
			<Select.Trigger {...attributes} class="w-full" {@attach followReset}>
				{chosenLabel}
			</Select.Trigger>
			<Select.Content>
				{#each options as option (option.value)}
					<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
	{/snippet}
</FormField>
