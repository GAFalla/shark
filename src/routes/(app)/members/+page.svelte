<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import Page from '#lib/components/page/page.svelte';
	import PageSection from '#lib/components/page/page-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import InvitationsTable from './invitations-table.svelte';
	import InviteForm from './invite-form.svelte';
	import MembersTable from './members-table.svelte';
	import { getMembers } from './members.remote.ts';

	const data = $derived(await getMembers());
	const user = $derived(await getUser());
</script>

<Page
	title={m.members_heading()}
	description={m.members_description({ workspace: user.workspace.name })}
>
	<!-- A list page: the way to add one comes first, then the list. -->
	{#if data.canInvite}
		<InviteForm />
	{/if}

	<PageSection title={m.members_current_heading()}>
		<MembersTable members={data.members} workspace={user.workspace.name} />
	</PageSection>

	{#if data.invitations.length}
		<InvitationsTable invitations={data.invitations} />
	{/if}
</Page>
