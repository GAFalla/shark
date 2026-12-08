<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	// The primitive. Forms use it through FormField (src/lib/components/forms/form-field.svelte),
	// which links the label, hint and errors to the control.

	const { Story } = defineMeta({
		title: 'UI/Field',
		component: Field.Field,
		tags: ['autodocs']
	});
</script>

<Story name="Vertical">
	{#snippet template()}
		<Field.Field class="w-72">
			<Field.Label for="vertical-name">Name</Field.Label>
			<Input id="vertical-name" aria-describedby="vertical-name-hint" />
			<Field.Description id="vertical-name-hint">
				As others in your workspace see it.
			</Field.Description>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field data-invalid={true} class="w-72">
			<Field.Label for="invalid-email">Email</Field.Label>
			<Input
				id="invalid-email"
				value="not-an-email"
				aria-invalid="true"
				aria-describedby="invalid-email-error"
			/>
			<Field.Error id="invalid-email-error">Enter a valid email address.</Field.Error>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Several errors">
	{#snippet template()}
		<Field.Field data-invalid={true} class="w-72">
			<Field.Label for="several-name">Name</Field.Label>
			<Input id="several-name" aria-invalid="true" aria-describedby="several-name-error" />
			<Field.Error
				id="several-name-error"
				errors={[
					{ message: 'Enter your name.' },
					{ message: 'Keep it to 100 characters or fewer.' }
				]}
			/>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Horizontal">
	{#snippet template()}
		<Field.Field orientation="horizontal" class="w-96">
			<Field.Content>
				<Field.Label for="horizontal-name">Workspace name</Field.Label>
				<Field.Description>Shown to everyone in it.</Field.Description>
			</Field.Content>
			<Input id="horizontal-name" />
		</Field.Field>
	{/snippet}
</Story>

<Story name="Responsive">
	{#snippet template()}
		<Field.Group class="w-full max-w-xl">
			<Field.Field orientation="responsive">
				<Field.Content>
					<Field.Label for="responsive-name">Name</Field.Label>
					<Field.Description>Side by side when there is room.</Field.Description>
				</Field.Content>
				<Input id="responsive-name" />
			</Field.Field>
		</Field.Group>
	{/snippet}
</Story>

<Story name="Set and group">
	{#snippet template()}
		<Field.Set class="w-72">
			<Field.Legend>Your account</Field.Legend>
			<Field.Description>How others see you, and how you sign in.</Field.Description>
			<Field.Group>
				<Field.Field>
					<Field.Label for="set-name">Name</Field.Label>
					<Input id="set-name" />
				</Field.Field>
				<Field.Separator />
				<Field.Field>
					<Field.Label for="set-email">Email</Field.Label>
					<Input id="set-email" type="email" />
				</Field.Field>
			</Field.Group>
		</Field.Set>
	{/snippet}
</Story>
