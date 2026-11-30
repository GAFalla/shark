<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { getAllNotes } from './admin.remote.ts';

	const notes = $derived(await getAllNotes());
</script>

<svelte:head>
	<title>Admin · shark</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md items-center p-gutter">
	<Card.Root class="w-full">
		<Card.Header>
			<h1 class="text-heading">Admin</h1>
			<Card.Description>Every user's notes. Only admins can open this page.</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if notes.length}
				<ul class="grid gap-field">
					{#each notes as note (note.id)}
						<li class="grid">
							<span class="text-body">{note.text}</span>
							<span class="text-caption text-muted-foreground">{note.owner}</span>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="text-body text-muted-foreground">Nobody has written a note yet.</p>
			{/if}
		</Card.Content>
		<Card.Footer>
			<Button variant="outline" href={resolve('/')}>Back</Button>
		</Card.Footer>
	</Card.Root>
</main>
