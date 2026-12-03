<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import { m } from '#lib/paraglide/messages.js';

	const user = $derived(await getUser());
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.home_heading()}</h1>
	<p class="text-body text-muted-foreground">
		{m.home_signed_in_as({ name: user.name, email: user.email })}
	</p>
</header>
