<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';

	const user = $derived(await getUser());
</script>

<svelte:head>
	<title>shark</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">Home</h1>
	<p class="text-body text-muted-foreground">Signed in as {user.name} ({user.email}).</p>
</header>
