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

<main class="mx-auto flex min-h-screen max-w-md items-center p-6">
	<Card.Root class="w-full">
		<Card.Header>
			<h1 class="text-2xl font-semibold">shark</h1>
			<Card.Description>
				{#if user}
					Signed in as {user.name} ({user.email}).
				{:else}
					You are not signed in.
				{/if}
			</Card.Description>
		</Card.Header>
		<Card.Footer class="gap-2">
			{#if user}
				<form {...signOut}>
					<Button type="submit" variant="outline" disabled={!!signOut.pending}>Sign out</Button>
				</form>
			{:else}
				<Button href={resolve('/sign-in')}>Sign in</Button>
				<Button href={resolve('/sign-up')} variant="outline">Create account</Button>
			{/if}
		</Card.Footer>
	</Card.Root>
</main>
