<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { addNote, getNotes, removeNote } from './notes.remote.ts';
	import { noteSchema } from './notes.schema.ts';

	const notes = $derived(await getNotes());
	const { text } = addNote.fields;
</script>

<svelte:head>
	<title>Notes · shark</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md items-center p-gutter">
	<Card.Root class="w-full">
		<Card.Header>
			<h1 class="text-heading">Notes</h1>
			<Card.Description>Only you can see these.</Card.Description>
		</Card.Header>
		<Card.Content class="grid gap-stack">
			<form {...addNote.preflight(noteSchema)} novalidate class="grid gap-field">
				<Label for="note-text">New note</Label>
				<Input id="note-text" autocomplete="off" {...text.as('text')} />
				{#each text.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
				<Button type="submit" disabled={!!addNote.pending}>Add note</Button>
			</form>

			{#if notes.length}
				<ul class="grid gap-field">
					{#each notes as note (note.id)}
						{@const remove = removeNote.for(note.id)}
						<li class="flex items-center justify-between gap-4">
							<span class="text-body">{note.text}</span>
							<form {...remove}>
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
		</Card.Content>
		<Card.Footer>
			<Button variant="outline" href={resolve('/')}>Back</Button>
		</Card.Footer>
	</Card.Root>
</main>
