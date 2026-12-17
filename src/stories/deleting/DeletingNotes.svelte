<script lang="ts">
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { keepFocus } from '#lib/keep-focus.ts';
	import { toastUndo } from '#lib/toast-undo.ts';

	// For the "Deleting and undoing" stories: what the notes page does, without a server.
	type Note = { text: string; author: string };

	let notes = $state<Note[]>([
		{ text: 'Find the moth in relay 70', author: 'You' },
		{ text: 'Book the room for Thursday', author: 'Grace Hopper' },
		{ text: 'Order more tape', author: 'You' }
	]);
	let deleting = $state<Note>();
	let confirming = $state(false);

	const without = (gone: Note) => notes.filter(({ text }) => text !== gone.text);

	function deleteOwn(note: Note) {
		const before = [...notes];
		notes = without(note);
		toastUndo('Note deleted', {
			undo: () => {
				// Back where it was, among whatever is there now.
				notes = before.filter((each) => each.text === note.text || notes.includes(each));
				return Promise.resolve();
			},
			undone: 'Note put back',
			failed: 'Could not put the note back. Try again.',
			restored: () =>
				document
					.querySelector<HTMLElement>(`[data-note="${CSS.escape(note.text)}"] button`)
					?.focus()
		});
	}
</script>

<Item.Group class="max-w-md gap-2" {@attach keepFocus()}>
	{#each notes as note (note.text)}
		<Item.Root variant="outline" size="sm" role="listitem" data-note={note.text}>
			<Item.Content>
				<Item.Title>{note.text}</Item.Title>
				<Item.Description>{note.author}</Item.Description>
			</Item.Content>
			<Item.Actions>
				<Button
					variant="outline"
					size="sm"
					aria-label="Delete note: {note.text}"
					onclick={() => {
						if (note.author === 'You') {
							deleteOwn(note);
						} else {
							deleting = note;
							confirming = true;
						}
					}}
				>
					Delete
				</Button>
			</Item.Actions>
		</Item.Root>
	{/each}
</Item.Group>

{#if deleting}
	{@render deletion(deleting)}
{/if}

{#snippet deletion(note: Note)}
	<ConfirmDialog
		bind:open={confirming}
		title="Delete the note by {note.author}?"
		description="It goes for everyone in the workspace, and cannot be brought back: “{note.text}”"
		confirm="Delete"
		succeeded="Note deleted"
		failed="Could not delete the note. Try again."
		action={() => {
			notes = without(note);
			return Promise.resolve();
		}}
	/>
{/snippet}

<Toaster />
