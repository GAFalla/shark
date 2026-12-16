<!--
@component
One field of a form: its label, its control, a hint and what is wrong with it, linked so that a
screen reader reads them together. Every field of a form uses it, except a choice from a list,
which is a Form select.
-->

<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Field from '#lib/components/ui/field/index.js';

	// One field of a form: its label, its control, a hint, and what is wrong with it.
	//
	// The control is given an id and `aria-describedby`, so a screen reader reads the hint and the
	// errors with the field when it is focused. The errors are deliberately not a live region: they
	// change as people type (src/lib/form-validation.svelte.ts), and announcing each change would
	// keep interrupting. People hear them when they come back to the field, and a submission that
	// fails takes them to the first field with an error.

	type Props = {
		label: string;
		/** What is wrong with the field, from the remote form: `fields.email.issues()`. */
		issues?: readonly { message: string }[];
		/** A hint that is always shown, such as what a password needs. */
		description?: string;
		/** Shown beside the label, such as a "Forgot password?" link. */
		aside?: Snippet;
		/** The control, given the attributes that link it to the label, the hint and the errors. */
		control: Snippet<[{ id: string; 'aria-describedby': string | undefined }]>;
		class?: string;
	};

	let { label, issues, description, aside, control, class: className }: Props = $props();

	const uid = $props.id();
	const invalid = $derived(!!issues?.length);
	const describedBy = $derived(
		[description && `${uid}-description`, invalid && `${uid}-error`].filter(Boolean).join(' ') ||
			undefined
	);
</script>

<Field.Field data-invalid={invalid} class={['gap-field', className]}>
	{#if aside}
		<div class="flex items-center justify-between">
			<Field.Label for="{uid}-control">{label}</Field.Label>
			{@render aside()}
		</div>
	{:else}
		<Field.Label for="{uid}-control">{label}</Field.Label>
	{/if}
	{@render control({ id: `${uid}-control`, 'aria-describedby': describedBy })}
	{#if description}
		<Field.Description id="{uid}-description" class="text-caption">{description}</Field.Description>
	{/if}
	<!-- `role={undefined}` takes away the role="alert" the primitive gives it: see above. -->
	<Field.Error id="{uid}-error" role={undefined} class="text-body" errors={issues && [...issues]} />
</Field.Field>
