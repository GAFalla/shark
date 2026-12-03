<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { getUser } from '#lib/auth.remote.ts';
	import { addNote, getNotes, removeNote } from './notes.remote.ts';
	import { noteSchema } from './notes.schema.ts';

	const uid = $props.id();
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
		try {
			// The note shows straight away. The override ends when the server answers: with the
			// saved list if it worked, or the list as it was if it did not.
			const added = await form.submit().updates(
				getNotes().withOverride((current) => [
					// A placeholder for the screen only, until the server sends the saved note. The
					// cast stands in for the checks the domain makes on the server.
					{
						id: crypto.randomUUID(),
						text: (form.fields.text.value() ?? '').trim(),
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
		} catch {
			toast.error(m.notes_add_failed());
		}
	})}
	novalidate
	class="grid gap-field"
>
	<Label for="{uid}-text">{m.notes_new_label()}</Label>
	<Input id="{uid}-text" autocomplete="off" {...text.as('text')} />
	{#each text.issues() as issue (issue.message)}
		<p class="text-body text-destructive">{issue.message}</p>
	{/each}
	<Button type="submit" class="justify-self-start" disabled={!!addNote.pending}>
		{m.notes_add()}
	</Button>
</form>

{#if notes.length}
	<ul class="grid gap-field">
		{#each notes as note (note.id)}
			{const remove = removeNote.for(note.id)}
			<li class="flex items-center justify-between gap-4">
				<span class="grid">
					<span class="text-body">{note.text}</span>
					<span class="text-caption text-muted-foreground">
						{note.mine ? m.notes_author_you() : note.author}
					</span>
				</span>
				{#if note.canDelete}
					<form
						{...remove.enhance(async (form) => {
							try {
								// The note disappears straight away, and comes back if the server refuses.
								await form
									.submit()
									.updates(
										getNotes().withOverride((current) => current.filter(({ id }) => id !== note.id))
									);
								toast.success(m.notes_deleted());
							} catch {
								toast.error(m.notes_delete_failed());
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
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="text-body text-muted-foreground">{m.notes_empty()}</p>
{/if}
