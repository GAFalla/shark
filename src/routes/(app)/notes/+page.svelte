<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { toastUndo } from '#lib/toast-undo.ts';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import Page from '#lib/components/page/page.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import { getUser } from '#lib/auth.remote.ts';
	import { addNote, getNotes, removeNote, restoreNote } from './notes.remote.ts';
	import { noteSchema } from './notes.schema.ts';

	const notes = $derived(await getNotes());
	const user = $derived(await getUser());
	const { text } = addNote.fields;

	/** Someone else's note being deleted, while the question is open or closing. */
	let deleting = $state<(typeof notes)[number]>();
	let confirming = $state(false);
</script>

<Page
	title={m.notes_heading()}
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
					getNotes().withOverride((current) => [
						// A placeholder for the screen only, until the server sends the saved note. The
						// cast stands in for the checks the domain makes on the server.
						{
							...placeholder,
							author: user.name,
							mine: true,
							// Not deletable until it is saved: its id exists only in this browser.
							canDelete: false
						} as (typeof current)[number],
						...current
					])
				);
				if (added) {
					form.element.reset();
					toast.success(m.notes_added());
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
			{m.notes_add()}
		</Button>
	</form>

	{#if notes.length}
		<Item.Group class="gap-2">
			{#each notes as note (note.id)}
				{const remove = $derived(removeNote.for(note.id))}
				<Item.Root variant="outline" size="sm" role="listitem">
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
											await form
												.submit()
												.updates(
													getNotes().withOverride((current) =>
														current.filter((each) => each.id !== id)
													)
												);
											toastUndo(m.notes_deleted(), {
												undo: () => restoreNote({ id }),
												undone: m.notes_restored(),
												failed: m.notes_restore_failed()
											});
										} catch (caught) {
											toastFailure(m.notes_delete_failed(), caught);
										}
									})}
								>
									<Input {...remove.fields.id.as('hidden', note.id)} />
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
	{:else}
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

{#snippet deletion(note: (typeof notes)[number])}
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
			return [getNotes().withOverride((current) => current.filter((each) => each.id !== id))];
		}}
	>
		<Input {...remove.fields.id.as('hidden', note.id)} />
	</ConfirmDialog>
{/snippet}
