<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import ActionDialog from '#lib/components/forms/action-dialog.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { PASSWORD_MIN_LENGTH } from '#lib/auth.schema.ts';
	import { changePassword } from './account.remote.ts';
	import { changePasswordSchema } from './account.schema.ts';

	const { _currentPassword, _newPassword } = changePassword.fields;
	let changing = $state(false);
</script>

<Item.Root variant="outline" role="listitem">
	<Item.Content>
		<Item.Title>{m.account_password_heading()}</Item.Title>
		<Item.Description>{m.account_password_description()}</Item.Description>
	</Item.Content>
	<Item.Actions>
		<Button variant="outline" size="sm" onclick={() => (changing = true)}>
			{m.account_password_submit()}
		</Button>
	</Item.Actions>
</Item.Root>

<ActionDialog
	bind:open={changing}
	form={changePassword}
	schema={changePasswordSchema}
	title={m.account_password_submit()}
	description={m.account_password_description()}
	submit={m.account_password_submit()}
	failed={m.account_password_failed()}
	onsuccess={() => toast.success(m.account_password_changed())}
>
	<FormField label={m.account_password_current()} issues={_currentPassword.issues()}>
		{#snippet control(attributes)}
			<Input {...attributes} autocomplete="current-password" {..._currentPassword.as('password')} />
		{/snippet}
	</FormField>
	<FormField
		label={m.account_password_new()}
		description={m.password_hint({ min: PASSWORD_MIN_LENGTH })}
		issues={_newPassword.issues()}
	>
		{#snippet control(attributes)}
			<Input {...attributes} autocomplete="new-password" {..._newPassword.as('password')} />
		{/snippet}
	</FormField>
</ActionDialog>
