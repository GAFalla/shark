<!--
@component
A form in a dialog: how anything already saved is changed, and anything that takes a password. It
stays open while the form is refused or fails, and closing it forgets what was typed. A form that
adds something new goes on the page instead. For something that cannot be undone, such as deleting
an account, pass `destructive`: it is announced as an alert, a click outside does not close it, and
its button is red.

The end-to-end tests in `src/routes/(app)/account/` show it saving, failing and forgetting.
-->

<script lang="ts" generics="Input extends RemoteFormInput, Output">
	import type { Snippet } from 'svelte';
	import type { RemoteForm, RemoteFormInput } from '$app/server';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { formValidation, type FormSchema } from '#lib/form-validation.svelte.ts';

	// A form in a dialog: how anything is changed that is already saved, and anything that takes a
	// password. The page behind it only shows what is saved; a button there opens this.
	//
	// It stays open while the form is refused or fails, with what was typed. Cancel, Escape and the
	// close button forget what was typed without asking: closing is how to say "never mind". It is
	// forgotten because the form leaves the page with the dialog (src/lib/form-validation.svelte.ts),
	// so next time it opens with what is saved.

	type Props = {
		open: boolean;
		form: RemoteForm<Input, Output>;
		schema: FormSchema<Input>;
		title: string;
		description: string;
		/** The submit button's text: what it does, such as "Save name". */
		submit: string;
		/** The button's text while the form is being sent, if it should change. */
		submitting?: string;
		/** The toast when the server fails. */
		failed: string;
		/** Runs before the form is sent. Answer false to keep the dialog open and send nothing. */
		before?: () => Promise<boolean>;
		/** Runs once it has worked, after the dialog has closed: show the toast here. */
		onsuccess: () => void;
		/** For what cannot be undone: an alert dialog, with a red button. */
		destructive?: boolean;
		/** The fields, each a FormField. */
		children: Snippet;
	};

	let {
		open = $bindable(false),
		form,
		schema,
		title,
		description,
		submit,
		submitting,
		failed,
		before,
		onsuccess,
		destructive = false,
		children
	}: Props = $props();
</script>

{#snippet body(cancel: Snippet)}
	<form
		{...form.enhance(async (sending) => {
			try {
				if (before && !(await before())) return;
				if (await sending.submit()) {
					open = false;
					onsuccess();
				}
			} catch (caught) {
				toastFailure(failed, caught);
			}
		})}
		{@attach formValidation(form, schema)}
		novalidate
		class="grid gap-stack"
	>
		{@render children()}
		<Dialog.Footer>
			{@render cancel()}
			<Button
				type="submit"
				variant={destructive ? 'destructive' : 'default'}
				disabled={!!form.pending}
			>
				{#if form.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
				{form.pending && submitting ? submitting : submit}
			</Button>
		</Dialog.Footer>
	</form>
{/snippet}

{#snippet alertCancel()}
	<AlertDialog.Cancel>{m.form_cancel()}</AlertDialog.Cancel>
{/snippet}

{#snippet dialogCancel()}
	<Dialog.Close>
		{#snippet child({ props })}
			<Button variant="outline" {...props}>{m.form_cancel()}</Button>
		{/snippet}
	</Dialog.Close>
{/snippet}

{#if destructive}
	<AlertDialog.Root bind:open>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{title}</AlertDialog.Title>
				<AlertDialog.Description>{description}</AlertDialog.Description>
			</AlertDialog.Header>
			{@render body(alertCancel)}
		</AlertDialog.Content>
	</AlertDialog.Root>
{:else}
	<Dialog.Root bind:open>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>{title}</Dialog.Title>
				<Dialog.Description>{description}</Dialog.Description>
			</Dialog.Header>
			{@render body(dialogCancel)}
		</Dialog.Content>
	</Dialog.Root>
{/if}
