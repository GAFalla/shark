<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import InvitationCard from '#lib/components/app/invitation-card.svelte';
	import Page from '#lib/components/page/page.svelte';
	import PageSection from '#lib/components/page/page-section.svelte';
	import { getMyInvitations } from '#lib/invitations.remote.ts';
	import { m } from '#lib/paraglide/messages.js';

	const user = $derived(await getUser());
	// Someone who signed up after being invited finds their invitation here.
	const invitations = $derived(await getMyInvitations());
</script>

<Page
	title={m.home_heading()}
	tab={m.app_name()}
	description={m.home_signed_in_as({ name: user.name, email: user.email })}
>
	{#if invitations.length}
		<PageSection title={m.home_invitations_heading()}>
			{#each invitations as invitation (invitation.id)}
				<InvitationCard {invitation} />
			{/each}
		</PageSection>
	{/if}
</Page>
