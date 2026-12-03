<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getAllNotes } from './staff.remote.ts';

	const notes = $derived(await getAllNotes());
</script>

<svelte:head>
	<title>{m.page_title({ page: m.staff_heading() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.staff_heading()}</h1>
	<p class="text-body text-muted-foreground">{m.staff_description()}</p>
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
	<p class="text-body text-muted-foreground">{m.staff_empty()}</p>
{/if}
