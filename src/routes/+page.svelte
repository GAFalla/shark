<script lang="ts">
	import { resolve } from '$app/paths';
	import { getUser, signOut } from '#lib/auth.remote.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	const user = $derived(await getUser());
</script>

<svelte:head>
	<title>shark</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md items-center p-gutter">
	<Card.Root class="w-full">
		<Card.Header>
			<h1 class="text-heading">shark</h1>
			<Card.Description>Signed in as {user.name} ({user.email}).</Card.Description>
		</Card.Header>
		<Card.Footer class="gap-2">
			<Button href={resolve('/notes')}>Notes</Button>
			{#if user.isAdmin}
				<Button href={resolve('/(admin)/admin')} variant="outline">Admin</Button>
			{/if}
			<form {...signOut}>
				<Button type="submit" variant="outline" disabled={!!signOut.pending}>Sign out</Button>
			</form>
		</Card.Footer>
	</Card.Root>
</main>
