<script lang="ts">
	import InfoIcon from '@lucide/svelte/icons/info';
	import { goto } from '$app/navigation';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import InvitationCard from '#lib/components/app/invitation-card.svelte';
	import Page from '#lib/components/page/page.svelte';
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

<Page title={m.invitation_title()}>
	{#if closed}
		<Alert.Root role="status">
			<InfoIcon />
			<Alert.Description>{closed}</Alert.Description>
		</Alert.Root>
		<!-- Nothing more to do here, so the page offers the way on. -->
		<div>
			<Button href={resolve('/(app)')}>{m.invitation_go_home()}</Button>
		</div>
	{/if}

	{#if invitation.state === 'open'}
		<InvitationCard {invitation} onAccepted={() => goto(resolve('/(app)'))} />
	{/if}
</Page>
