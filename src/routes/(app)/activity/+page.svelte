<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getUser } from '#lib/auth.remote.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatDateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getActivity } from './activity.remote.ts';
	import { describeEntry } from './describe-entry.ts';

	// The workspace's audit log, for those whose role may read it (src/lib/server/page-permissions.ts).
	// Which page is in the address (`?before=` or `?after=` a cursor), so it can be shared and
	// reloaded, and works without JavaScript.
	const before = $derived(page.url.searchParams.get('before') ?? undefined);
	const after = $derived(page.url.searchParams.get('after') ?? undefined);
	const log = $derived(await getActivity({ before, after }));
	const user = $derived(await getUser());

	const pageAt = (side: 'before' | 'after', cursor: string) =>
		`${resolve('/(app)/activity')}?${new URLSearchParams({ [side]: cursor })}`;
</script>

<svelte:head>
	<title>{m.page_title({ page: m.activity_heading() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.activity_heading()}</h1>
	<p class="text-body text-muted-foreground">
		{m.activity_description({ workspace: user.workspace.name })}
	</p>
</header>

{#if log.entries.length}
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.activity_column_when()}</Table.Head>
				<Table.Head>{m.activity_column_what()}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each log.entries as entry (entry.id)}
				<Table.Row>
					<Table.Cell class="align-top text-muted-foreground">
						<time datetime={entry.occurredAt.toISOString()}>
							{formatDateTime(entry.occurredAt)}
						</time>
					</Table.Cell>
					<Table.Cell class="wrap-anywhere whitespace-normal">{describeEntry(entry)}</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>

	{#if log.newer || log.older}
		<nav aria-label={m.activity_pages()} class="flex justify-between gap-2">
			{#if log.newer}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- pageAt() uses resolve() -->
				<Button variant="outline" href={pageAt('after', log.newer)}>
					<ChevronLeftIcon />
					{m.activity_newer()}
				</Button>
			{/if}
			{#if log.older}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- pageAt() uses resolve() -->
				<Button variant="outline" class="ml-auto" href={pageAt('before', log.older)}>
					{m.activity_older()}
					<ChevronRightIcon />
				</Button>
			{/if}
		</nav>
	{/if}
{:else}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon"><HistoryIcon /></Empty.Media>
			<Empty.Title>{m.activity_empty_title()}</Empty.Title>
			<Empty.Description>{m.activity_empty_description()}</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{/if}
