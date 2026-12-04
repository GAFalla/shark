<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import { m } from '#lib/paraglide/messages.js';
	import InvitationsTable from './invitations-table.svelte';
	import InviteForm from './invite-form.svelte';
	import MembersTable from './members-table.svelte';
	import { getMembers } from './members.remote.ts';

	const data = $derived(await getMembers());
	const user = $derived(await getUser());
</script>

<svelte:head>
	<title>{m.page_title({ page: m.members_heading() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.members_heading()}</h1>
	<p class="text-body text-muted-foreground">
		{m.members_description({ workspace: user.workspace.name })}
	</p>
</header>

<MembersTable members={data.members} workspace={user.workspace.name} />

{#if data.canInvite}
	<InviteForm />
{/if}

{#if data.invitations.length}
	<InvitationsTable invitations={data.invitations} />
{/if}
