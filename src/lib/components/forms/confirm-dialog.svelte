<!--
@component
Asks before doing something that affects other people or cannot be reversed. Its button names what
it does, such as "Remove", and "Go back" has focus. Anything else is done at once, with "Undo" in
its toast (`toastUndo`). To ask for a password or a reason as well, use an Action dialog.

The guide under Patterns/Deleting and undoing says which to use.
-->

<script lang="ts" generics="Input extends RemoteFormInput | void, Output">
	import type { Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import type { RemoteForm, RemoteFormInput, RemoteQueryUpdate } from '$app/server';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { placeLostFocus } from '#lib/keep-focus.ts';
	import { toastFailure } from '#lib/toast-failure.ts';

	type Props = {
		open: boolean;
		/** The question, naming what it is about: "Remove Ada Lovelace?". */
		title: string;
		/** What happens if they go on, and whether it can be put right. */
		description: string;
		/** What the button does, in the question's own word: "Remove". */
		confirm: string;
		/** The toast once it has worked. */
		succeeded: string;
		/** The toast when it fails. */
		failed: string;
		/** Runs before anything is sent. Answer false to leave everything as it is. */
		before?: () => Promise<boolean>;
	} & (
		| {
				/** A remote form, or one of several: `removeNote.for(note.id)`. */
				form: Pick<RemoteForm<Input, Output>, 'enhance'>;
				/** The form's hidden fields. */
				children?: Snippet;
				/**
				 * What the page shows before the server answers, when that is predictable: the dialog
				 * closes at once. Without it, the dialog stays open with a spinner until the answer.
				 */
				updates?: () => RemoteQueryUpdate[];
				action?: never;
		  }
		| {
				/** For a change that is a command rather than a form. The dialog closes at once. */
				action: () => Promise<unknown>;
				form?: never;
				children?: never;
				updates?: never;
		  }
	);

	let {
		open = $bindable(false),
		title,
		description,
		confirm,
		succeeded,
		failed,
		before,
		form,
		children,
		updates,
		action
	}: Props = $props();

	let busy = $state(false);
	let cancel = $state<HTMLElement | null>(null);
	/** What had focus when it opened, to go back to. */
	let opener: Element | null = null;

	async function go(send: () => Promise<unknown>, atOnce: boolean) {
		// Read once: by the time the server answers, the dialog may be asking about something else.
		const said = { succeeded, failed };
		busy = true;
		try {
			if (before && !(await before())) return;
			if (atOnce) open = false;
			// A form answers false when its input is refused.
			if ((await send()) === false) return;
			if (!atOnce) open = false;
			toast.success(said.succeeded);
		} catch (caught) {
			toastFailure(said.failed, caught);
		} finally {
			busy = false;
		}
	}
</script>

{#snippet buttons(props: { type: 'submit' } | { type: 'button'; onclick: () => void })}
	<AlertDialog.Footer>
		<AlertDialog.Cancel bind:ref={cancel}>{m.confirm_go_back()}</AlertDialog.Cancel>
		<Button {...props} variant="destructive" disabled={busy}>
			{#if busy}<Spinner role="presentation" aria-hidden="true" />{/if}
			{confirm}
		</Button>
	</AlertDialog.Footer>
{/snippet}

<AlertDialog.Root bind:open>
	<!-- Cancelling is the safe answer, so focus starts on it: pressing Enter by habit changes
		nothing. -->
	<AlertDialog.Content
		onOpenAutoFocus={(event: Event) => {
			opener = document.activeElement;
			event.preventDefault();
			cancel?.focus();
		}}
		onCloseAutoFocus={(event: Event) => {
			// Focus goes back to what opened it, unless that was in a row this removed: then to where
			// the row was, which `keepFocus` on the list knows.
			if (opener?.isConnected) return;
			event.preventDefault();
			placeLostFocus();
		}}
	>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			<AlertDialog.Description>{description}</AlertDialog.Description>
		</AlertDialog.Header>
		{#if form}
			<form
				{...form.enhance((sending) =>
					go(
						() => (updates ? sending.submit().updates(...updates()) : sending.submit()),
						updates !== undefined
					)
				)}
			>
				{@render children?.()}
				{@render buttons({ type: 'submit' })}
			</form>
		{:else if action}
			{@render buttons({ type: 'button', onclick: () => void go(action, true) })}
		{/if}
	</AlertDialog.Content>
</AlertDialog.Root>
