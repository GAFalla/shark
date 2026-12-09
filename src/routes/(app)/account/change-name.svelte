<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import ActionDialog from '#lib/components/forms/action-dialog.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { renameAccount } from './account.remote.ts';
	import { renameSchema } from './account.schema.ts';

	let { name: current }: { name: string } = $props();

	const { name } = renameAccount.fields;
	let changing = $state(false);
</script>

<Item.Root variant="outline" role="listitem">
	<Item.Content>
		<Item.Title>{m.account_name_heading()}</Item.Title>
		<Item.Description>{current}</Item.Description>
	</Item.Content>
	<Item.Actions>
		<Button variant="outline" size="sm" onclick={() => (changing = true)}>
			{m.account_name_change()}
		</Button>
	</Item.Actions>
</Item.Root>

<ActionDialog
	bind:open={changing}
	form={renameAccount}
	schema={renameSchema}
	title={m.account_name_change()}
	description={m.account_name_description()}
	submit={m.account_name_save()}
	failed={m.account_name_failed()}
	onsuccess={() => toast.success(m.account_name_saved())}
>
	<FormField label={m.field_name()} issues={name.issues()}>
		{#snippet control(attributes)}
			<Input {...attributes} autocomplete="name" {...name.as('text', current)} />
		{/snippet}
	</FormField>
</ActionDialog>
