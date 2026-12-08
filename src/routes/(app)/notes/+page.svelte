<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import { getUser } from '#lib/auth.remote.ts';
	import { addNote, getNotes, removeNote } from './notes.remote.ts';
	import { noteSchema } from './notes.schema.ts';

	const notes = $derived(await getNotes());
	const user = $derived(await getUser());
	const { text } = addNote.fields;
</script>

<svelte:head>
	<title>{m.page_title({ page: m.notes_heading() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.notes_heading()}</h1>
	<p class="text-body text-muted-foreground">
		{m.notes_description({ workspace: user.workspace.name })}
	</p>
</header>

<form
	{...addNote.preflight(noteSchema).enhance(async (form) => {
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
	{@attach formValidation(addNote)}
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
						<form
							{...remove.enhance(async (form) => {
								try {
									// The note disappears straight away, and comes back if the server refuses.
									await form
										.submit()
										.updates(
											getNotes().withOverride((current) =>
												current.filter(({ id }) => id !== note.id)
											)
										);
									toast.success(m.notes_deleted());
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
