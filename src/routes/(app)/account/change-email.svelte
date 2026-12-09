<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import ActionDialog from '#lib/components/forms/action-dialog.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { changeEmail } from './account.remote.ts';
	import { changeEmailSchema } from './account.schema.ts';

	let { email: current }: { email: string } = $props();

	const { email } = changeEmail.fields;
	let changing = $state(false);
</script>

<Item.Root variant="outline" role="listitem">
	<Item.Content>
		<Item.Title>{m.account_email_heading()}</Item.Title>
		<Item.Description>{current}</Item.Description>
	</Item.Content>
	<Item.Actions>
		<Button variant="outline" size="sm" onclick={() => (changing = true)}>
			{m.account_email_change()}
		</Button>
	</Item.Actions>
</Item.Root>

<ActionDialog
	bind:open={changing}
	form={changeEmail}
	schema={changeEmailSchema}
	title={m.account_email_change()}
	description={m.account_email_description({ email: current })}
	submit={m.account_email_submit()}
	failed={m.account_email_failed()}
	onsuccess={() =>
		// The approval goes to the address they have now.
		toast.success(m.account_email_sent({ email: current }))}
>
	<FormField label={m.account_email_label()} issues={email.issues()}>
		{#snippet control(attributes)}
			<Input {...attributes} autocomplete="email" {...email.as('email')} />
		{/snippet}
	</FormField>
</ActionDialog>
