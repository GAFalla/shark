<script lang="ts">
	import FormField from '#lib/components/forms/form-field.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { liveRegion } from '#lib/announce.ts';

	// For the Form field stories: a field checked once it has been left, then as it is typed in,
	// as formValidation does (src/lib/form-validation.svelte.ts), with the live region the root
	// layout has.
	let value = $state('');
	let left = $state(false);
	const issues = $derived(
		left && !value.includes('@')
			? [{ message: 'Enter an email address in the form name@example.com.' }]
			: []
	);
</script>

<div class="grid w-72 gap-stack">
	<FormField label="Email" {issues}>
		{#snippet control(attributes)}
			<Input {...attributes} type="email" bind:value onblur={() => (left = true)} />
		{/snippet}
	</FormField>
	<FormField label="Name">
		{#snippet control(attributes)}
			<Input {...attributes} />
		{/snippet}
	</FormField>
</div>

<div class="sr-only" role="status" data-testid="announced" {@attach liveRegion}></div>
