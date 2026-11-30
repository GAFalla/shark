<script lang="ts">
	import { getAllNotes } from './admin.remote.ts';

	const notes = $derived(await getAllNotes());
</script>

<svelte:head>
	<title>Admin · shark</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">Admin</h1>
	<p class="text-body text-muted-foreground">Every user's notes. Only admins can open this page.</p>
</header>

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
