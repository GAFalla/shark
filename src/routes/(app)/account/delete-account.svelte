<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import { formatList } from '#lib/format.ts';
	import { deleteAccount } from './account.remote.ts';
	import { deleteAccountSchema } from './account.schema.ts';

	let {
		blockedBy,
		deletes
	}: {
		/** Workspaces that would be left with nobody to run them. */
		blockedBy: string[];
		/** Workspaces with nobody else in them, which go too. */
		deletes: string[];
	} = $props();

	const { _password } = deleteAccount.fields;

	let confirming = $state(false);
	const uid = $props.id();
</script>

<Item.Root variant="outline" role="listitem">
	<Item.Content>
		<Item.Title>{m.account_delete_heading()}</Item.Title>
		<Item.Description>{m.account_delete_description()}</Item.Description>
		{#if blockedBy.length}
			<!-- Why the button is switched off, read with it. -->
			<Item.Description id="{uid}-blocked">
				{m.account_delete_blocked({ workspaces: formatList(blockedBy) })}
			</Item.Description>
		{:else if deletes.length}
			<Item.Description>
				{m.account_delete_also({ workspaces: formatList(deletes) })}
			</Item.Description>
		{/if}
	</Item.Content>
	<Item.Actions>
		<Button
			variant="destructive"
			size="sm"
			disabled={blockedBy.length > 0}
			aria-describedby={blockedBy.length ? `${uid}-blocked` : undefined}
			onclick={() => (confirming = true)}
		>
			{m.account_delete_open()}
		</Button>
	</Item.Actions>
</Item.Root>

<AlertDialog.Root bind:open={confirming}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.account_delete_title()}</AlertDialog.Title>
			<AlertDialog.Description>{m.account_delete_confirm_description()}</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			{...deleteAccount.enhance(async (form) => {
				try {
					// On success the server signs them out and sends them to the sign-in page.
					await form.submit();
				} catch (caught) {
					confirming = false;
					toastFailure(m.account_delete_failed(), caught);
				}
			})}
			{@attach formValidation(deleteAccount, deleteAccountSchema)}
			novalidate
			class="grid gap-stack"
		>
			<FormField label={m.field_password()} issues={_password.issues()}>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="current-password" {..._password.as('password')} />
				{/snippet}
			</FormField>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>{m.account_delete_cancel()}</AlertDialog.Cancel>
				<Button type="submit" variant="destructive" disabled={!!deleteAccount.pending}>
					{#if deleteAccount.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
					{m.account_delete_confirm()}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>
