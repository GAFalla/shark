<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { addNote, getNotes, removeNote } from './notes.remote.ts';
	import { noteSchema } from './notes.schema.ts';

	const uid = $props.id();
	const notes = $derived(await getNotes());
	const { text } = addNote.fields;
</script>

<svelte:head>
	<title>Notes · shark</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">Notes</h1>
	<p class="text-body text-muted-foreground">Only you can see these.</p>
</header>

<form
	{...addNote.preflight(noteSchema).enhance(async (form) => {
		try {
			// The note shows straight away. The override ends when the server answers: with the
			// saved list if it worked, or the list as it was if it did not.
			const added = await form
				.submit()
				.updates(
					getNotes().withOverride((current) => [
						{ id: crypto.randomUUID(), text: (form.fields.text.value() ?? '').trim() },
						...current
					])
				);
			if (added) {
				form.element.reset();
				toast.success('Note added');
			}
		} catch {
			toast.error('Could not add the note. Try again.');
		}
	})}
	novalidate
	class="grid gap-field"
>
	<Label for={`${uid}-text`}>New note</Label>
	<Input id={`${uid}-text`} autocomplete="off" {...text.as('text')} />
	{#each text.issues() as issue (issue.message)}
		<p class="text-body text-destructive">{issue.message}</p>
	{/each}
	<Button type="submit" class="justify-self-start" disabled={!!addNote.pending}>Add note</Button>
</form>

{#if notes.length}
	<ul class="grid gap-field">
		{#each notes as note (note.id)}
			{const remove = removeNote.for(note.id)}
			<li class="flex items-center justify-between gap-4">
				<span class="text-body">{note.text}</span>
				<form
					{...remove.enhance(async (form) => {
						try {
							// The note disappears straight away, and comes back if the server refuses.
							await form
								.submit()
								.updates(
									getNotes().withOverride((current) => current.filter(({ id }) => id !== note.id))
								);
							toast.success('Note deleted');
						} catch {
							toast.error('Could not delete the note. Try again.');
						}
					})}
				>
					<Input {...remove.fields.id.as('hidden', note.id)} />
					<Button
						type="submit"
						variant="outline"
						size="sm"
						disabled={!!remove.pending}
						aria-label={`Delete note: ${note.text}`}
					>
						Delete
					</Button>
				</form>
			</li>
		{/each}
	</ul>
{:else}
	<p class="text-body text-muted-foreground">No notes yet.</p>
{/if}
