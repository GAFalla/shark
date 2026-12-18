<script lang="ts">
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { resolve } from '$app/paths';
	import { keepFocus } from '#lib/keep-focus.ts';
	import { getUser } from '#lib/auth.remote.ts';
	import InvitationCard from '#lib/components/app/invitation-card.svelte';
	import Page from '#lib/components/page/page.svelte';
	import PageSection from '#lib/components/page/page-section.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { formatDateTime } from '#lib/format.ts';
	import { getMyInvitations } from '#lib/invitations.remote.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { roleBadge, roleName } from '#lib/roles.ts';
	import { getActivity } from './activity/activity.remote.ts';
	import { describeEntry } from './activity/describe-entry.ts';
	import { getMembers } from './members/members.remote.ts';
	import { getNotes } from './notes/notes.remote.ts';

	// The workspace at a glance: what is waiting for them, then the newest few of each part of the
	// app they can open, each with the way to the rest. Things are done on those pages, not here.
	// "Page layouts" in AGENTS.md.

	/** How many of each the overview shows. */
	const NEWEST = 3;
	const MEMBERS_SHOWN = 5;

	/** The newest page of a list: the same request its own page makes, so it is loaded once. */
	const newest = { before: undefined, after: undefined };

	const user = $derived(await getUser());
	const may = (section: string) => user.sections.includes(section);

	// Someone who signed up after being invited finds their invitation here.
	const invitations = $derived(await getMyInvitations());
	const notes = $derived(may('/(app)/notes') ? await getNotes(newest) : undefined);
	const members = $derived(await getMembers());
	const activity = $derived(may('/(app)/activity') ? await getActivity(newest) : undefined);
</script>

<Page title={user.workspace.name} description={m.home_description()}>
	{#if invitations.length}
		<PageSection title={m.home_invitations_heading()}>
			<div role="list" class="grid gap-stack" {@attach keepFocus()}>
				{#each invitations as invitation (invitation.id)}
					<div role="listitem"><InvitationCard {invitation} /></div>
				{/each}
			</div>
		</PageSection>
	{/if}

	{#if notes}
		<PageSection title={m.home_notes_heading()}>
			{#snippet actions()}
				<Button variant="outline" size="sm" href={resolve('/(app)/notes')}>
					{m.home_notes_all()}
				</Button>
			{/snippet}
			{#if notes.notes.length}
				<Item.Group class="gap-2">
					{#each notes.notes.slice(0, NEWEST) as note (note.id)}
						<Item.Root variant="outline" size="sm" role="listitem">
							<Item.Content>
								<Item.Title>{note.text}</Item.Title>
								<Item.Description>
									{note.mine ? m.notes_author_you() : note.author}
								</Item.Description>
							</Item.Content>
						</Item.Root>
					{/each}
				</Item.Group>
			{:else}
				<Empty.Root>
					<Empty.Header>
						<Empty.Media variant="icon"><StickyNoteIcon /></Empty.Media>
						<Empty.Title>{m.notes_empty_title()}</Empty.Title>
						<Empty.Description>{m.notes_empty_description()}</Empty.Description>
					</Empty.Header>
					<Empty.Content>
						<Button variant="outline" href={resolve('/(app)/notes')}>
							{m.home_notes_add_first()}
						</Button>
					</Empty.Content>
				</Empty.Root>
			{/if}
		</PageSection>
	{/if}

	<PageSection title={m.members_heading()}>
		{#snippet actions()}
			<Button variant="outline" size="sm" href={resolve('/(app)/members')}>
				{m.home_members_all()}
			</Button>
		{/snippet}
		<Item.Group class="gap-2">
			{#each members.members.slice(0, MEMBERS_SHOWN) as member (member.id)}
				<Item.Root variant="outline" size="sm" role="listitem">
					<Item.Content>
						<Item.Title>
							{member.you ? m.members_you({ name: member.name }) : member.name}
						</Item.Title>
					</Item.Content>
					<Item.Actions>
						<Badge variant={roleBadge[member.role]}>{roleName(member.role)}</Badge>
					</Item.Actions>
				</Item.Root>
			{/each}
		</Item.Group>
		{#if members.members.length > MEMBERS_SHOWN}
			<p class="text-body text-muted-foreground">
				{m.home_members_more({ count: members.members.length - MEMBERS_SHOWN })}
			</p>
		{/if}
	</PageSection>

	{#if activity?.entries.length}
		<PageSection title={m.home_activity_heading()}>
			{#snippet actions()}
				<Button variant="outline" size="sm" href={resolve('/(app)/activity')}>
					{m.home_activity_all()}
				</Button>
			{/snippet}
			<Item.Group class="gap-2">
				{#each activity.entries.slice(0, NEWEST) as entry (entry.id)}
					<Item.Root variant="outline" size="sm" role="listitem">
						<Item.Content>
							<Item.Title>{describeEntry(entry)}</Item.Title>
							<Item.Description>
								<time datetime={entry.occurredAt.toISOString()}>
									{formatDateTime(entry.occurredAt)}
								</time>
							</Item.Description>
						</Item.Content>
					</Item.Root>
				{/each}
			</Item.Group>
		</PageSection>
	{/if}
</Page>
