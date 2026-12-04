<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatDateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getActivity } from './activity.remote.ts';
	import { describeEntry } from './describe-entry.ts';

	// The workspace's audit log, for those whose role may read it (src/lib/server/page-permissions.ts).
	const entries = $derived(await getActivity());
	const user = $derived(await getUser());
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

{#if entries.length}
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.activity_column_when()}</Table.Head>
				<Table.Head>{m.activity_column_what()}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each entries as entry (entry.id)}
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
{:else}
	<p class="text-body text-muted-foreground">{m.activity_empty()}</p>
{/if}
