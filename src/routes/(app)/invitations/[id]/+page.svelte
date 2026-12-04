<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import InvitationCard from '#lib/components/app/invitation-card.svelte';
	import { getMyInvitation } from '#lib/invitations.remote.ts';
	import { m } from '#lib/paraglide/messages.js';

	// Where the invitation email links to. Someone signed out is sent to sign in first, and comes
	// back here; someone without an account signs up, and finds the invitation on the home page.
	const invitation = $derived(await getMyInvitation(page.params.id ?? ''));

	const closed = $derived(
		{
			open: undefined,
			expired: m.invitation_state_expired({ inviter: invitation.inviterName }),
			accepted: m.invitation_state_accepted(),
			rejected: m.invitation_state_rejected(),
			canceled: m.invitation_state_canceled()
		}[invitation.state]
	);
</script>

<svelte:head>
	<title>{m.page_title({ page: m.invitation_title() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.invitation_title()}</h1>
	{#if closed}
		<p class="text-body text-muted-foreground">{closed}</p>
	{/if}
</header>

{#if invitation.state === 'open'}
	<InvitationCard {invitation} onAccepted={() => goto(resolve('/(app)'))} />
{/if}
