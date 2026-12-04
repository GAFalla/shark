<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import InvitationCard from '#lib/components/app/invitation-card.svelte';
	import { getMyInvitations } from '#lib/invitations.remote.ts';
	import { m } from '#lib/paraglide/messages.js';

	const uid = $props.id();
	const user = $derived(await getUser());
	// Someone who signed up after being invited finds their invitation here.
	const invitations = $derived(await getMyInvitations());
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

{#if invitations.length}
	<section class="grid gap-stack" aria-labelledby="{uid}-invitations">
		<h2 id="{uid}-invitations" class="text-subheading">{m.home_invitations_heading()}</h2>
		{#each invitations as invitation (invitation.id)}
			<InvitationCard {invitation} />
		{/each}
	</section>
{/if}
