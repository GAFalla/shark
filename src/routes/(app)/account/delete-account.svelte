<script lang="ts">
	import InfoIcon from '@lucide/svelte/icons/info';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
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
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2>{m.account_delete_heading()}</h2></Card.Title>
		<Card.Description>{m.account_delete_description()}</Card.Description>
	</Card.Header>
	<Card.Content class="grid gap-stack">
		{#if blockedBy.length}
			<Alert.Root variant="destructive">
				<TriangleAlertIcon />
				<Alert.Description>
					{m.account_delete_blocked({ workspaces: formatList(blockedBy) })}
				</Alert.Description>
			</Alert.Root>
		{:else if deletes.length}
			<Alert.Root>
				<InfoIcon />
				<Alert.Description>
					{m.account_delete_also({ workspaces: formatList(deletes) })}
				</Alert.Description>
			</Alert.Root>
		{/if}
		<Button
			variant="destructive"
			class="justify-self-start"
			disabled={blockedBy.length > 0}
			onclick={() => (confirming = true)}
		>
			{m.account_delete_open()}
		</Button>
	</Card.Content>
</Card.Root>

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
			{@attach formValidation(deleteAccount, deleteAccountSchema, {
				// Leaving is the safe way out of deleting an account.
				warnBeforeLeaving: false
			})}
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
					{m.account_delete_confirm()}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>
