<script lang="ts">
	import HistoryIcon from '@lucide/svelte/icons/history';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getUser } from '#lib/auth.remote.ts';
	import PageLinks from '#lib/components/page/page-links.svelte';
	import Page from '#lib/components/page/page.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatDateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { pageIn } from '#lib/paging.ts';
	import { getActivity } from './activity.remote.ts';
	import { describeEntry } from './describe-entry.ts';

	// The workspace's audit log, for those whose role may read it (src/lib/server/page-permissions.ts).
	const log = $derived(await getActivity(pageIn(page.url)));
	const user = $derived(await getUser());
</script>

<Page
	title={m.activity_heading()}
	older={!!log.newer}
	description={m.activity_description({ workspace: user.workspace.name })}
>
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

		<PageLinks label={m.activity_pages()} newer={log.newer} older={log.older} />
	{:else}
		<Empty.Root>
			<Empty.Header>
				<Empty.Media variant="icon"><HistoryIcon /></Empty.Media>
				<Empty.Title>{m.activity_empty_title()}</Empty.Title>
				<Empty.Description>{m.activity_empty_description()}</Empty.Description>
			</Empty.Header>
			<!-- A way to start: an invitation is the first thing it would show. -->
			<Empty.Content>
				<Button variant="outline" href={resolve('/(app)/members')}>
					{m.activity_empty_action()}
				</Button>
			</Empty.Content>
		</Empty.Root>
	{/if}
</Page>
