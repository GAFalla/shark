<script lang="ts">
	import { focusWhenBack, keepFocus } from '#lib/keep-focus.ts';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { toastUndo } from '#lib/toast-undo.ts';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import PageLinks from '#lib/components/page/page-links.svelte';
	import Page from '#lib/components/page/page.svelte';
	import { pageIn } from '#lib/paging.ts';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import { getUser } from '#lib/auth.remote.ts';
	import { addNote, getNotes, removeNote, restoreNote } from './notes.remote.ts';
	import { noteSchema } from './notes.schema.ts';

	/** Which page of the notes this is. */
	const place = $derived(pageIn(page.url));
	const list = $derived(await getNotes(place));
	const user = $derived(await getUser());
	const { text } = addNote.fields;

	/** Someone else's note being deleted, while the question is open or closing. */
	let deleting = $state<(typeof list.notes)[number]>();
	let confirming = $state(false);
</script>

<Page
	title={m.notes_heading()}
	older={!!list.newer}
	description={m.notes_description({ workspace: user.workspace.name })}
>
	<form
		{...addNote.enhance(async (form) => {
			// Read once, from the form itself, before submitting: the override below runs again
			// whenever the list redraws, and by then the field may have been cleared.
			const typed = new FormData(form.element).get(text.as('text').name);
			const placeholder = {
				id: crypto.randomUUID(),
				text: typeof typed === 'string' ? typed.trim() : ''
			};
			try {
				// The note shows straight away. The override ends when the server answers: with the
				// saved list if it worked, or the list as it was if it did not.
				const added = await form.submit().updates(
					getNotes(place).withOverride((current) => ({
						...current,
						notes: [
							// A placeholder for the screen only, until the server sends the saved note. The
							// cast stands in for the checks the domain makes on the server.
							{
								...placeholder,
								author: user.name,
								mine: true,
								// Not deletable until it is saved: its id exists only in this browser.
								canDelete: false
							} as (typeof current.notes)[number],
							...current.notes
						]
					}))
				);
				if (added) {
					form.element.reset();
					toast.success(m.notes_added());
					// It is at the top of the newest page, which may not be this one.
					if (list.newer) await goto(resolve('/(app)/notes'));
				}
			} catch (caught) {
				toastFailure(m.notes_add_failed(), caught);
			}
		})}
		{@attach formValidation(addNote, noteSchema)}
		novalidate
		class="grid gap-field"
	>
		<FormField label={m.notes_new_label()} issues={text.issues()}>
			{#snippet control(attributes)}
				<Input {...attributes} autocomplete="off" {...text.as('text')} />
			{/snippet}
		</FormField>
		<Button type="submit" class="justify-self-start" disabled={!!addNote.pending}>
			{#if addNote.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
			{m.notes_add()}
		</Button>
	</form>

	{#if list.notes.length}
		<Item.Group class="gap-2" {@attach keepFocus()}>
			{#each list.notes as note (note.id)}
				{const remove = $derived(removeNote.for(note.id))}
				<Item.Root variant="outline" size="sm" role="listitem" data-row={note.id}>
					<Item.Content>
						<Item.Title>{note.text}</Item.Title>
						<Item.Description>{note.mine ? m.notes_author_you() : note.author}</Item.Description>
					</Item.Content>
					{#if note.canDelete}
						<Item.Actions>
							{#if note.mine}
								<form
									{...remove.enhance(async (form) => {
										// Read once: the row is gone by the time they undo it.
										const { id } = note;
										try {
											// The note disappears straight away, and comes back if the server refuses.
											await form.submit().updates(
												getNotes(place).withOverride((current) => ({
													...current,
													notes: current.notes.filter((each) => each.id !== id)
												}))
											);
											toastUndo(m.notes_deleted(), {
												undo: () => restoreNote({ id }).updates(getNotes),
												undone: m.notes_restored(),
												failed: m.notes_restore_failed(),
												restored: () => focusWhenBack(id)
											});
										} catch (caught) {
											toastFailure(m.notes_delete_failed(), caught);
										}
									})}
								>
									<Input {...remove.fields.id.as('hidden', note.id)} />
									<!-- No spinner: the row goes at once, with this button. -->
									<Button
										type="submit"
										variant="outline"
										size="sm"
										disabled={!!remove.pending}
										aria-label={m.notes_delete_label({ text: note.text })}
									>
										{m.notes_delete()}
									</Button>
								</form>
							{:else}
								<Button
									variant="outline"
									size="sm"
									aria-label={m.notes_delete_label({ text: note.text })}
									onclick={() => {
										deleting = note;
										confirming = true;
									}}
								>
									{m.notes_delete()}
								</Button>
							{/if}
						</Item.Actions>
					{/if}
				</Item.Root>
			{/each}
		</Item.Group>
		<PageLinks label={m.notes_pages()} newer={list.newer} older={list.older} />
	{:else if !list.newer && !list.older}
		<Empty.Root>
			<Empty.Header>
				<Empty.Media variant="icon"><StickyNoteIcon /></Empty.Media>
				<Empty.Title>{m.notes_empty_title()}</Empty.Title>
				<Empty.Description>{m.notes_empty_description()}</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{/if}
</Page>

{#if deleting}
	{@render deletion(deleting)}
{/if}

{#snippet deletion(note: (typeof list.notes)[number])}
	{const remove = $derived(removeNote.for(note.id))}
	<ConfirmDialog
		bind:open={confirming}
		form={remove}
		title={m.notes_delete_title({ author: note.author })}
		description={m.notes_delete_description({ text: note.text })}
		confirm={m.notes_delete()}
		succeeded={m.notes_deleted()}
		failed={m.notes_delete_failed()}
		updates={() => {
			const { id } = note;
			return [
				getNotes(place).withOverride((current) => ({
					...current,
					notes: current.notes.filter((each) => each.id !== id)
				}))
			];
		}}
	>
		<Input {...remove.fields.id.as('hidden', note.id)} />
	</ConfirmDialog>
{/snippet}
