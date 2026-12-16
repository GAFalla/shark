<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { within } from 'storybook/test';
	import ListSkeleton from '#lib/components/loading/list-skeleton.svelte';
	import SlowSection from '#lib/components/loading/slow-section.svelte';
	import TableSkeleton from '#lib/components/loading/table-skeleton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { FakeQuery } from './fake-query.svelte.ts';
	import { expectSteadyHeight } from './steady-height.ts';

	// The shapes a slow section can have while it loads. Each story shows the skeleton beside the
	// content it stands in for, and checks that they are equally tall.
	const { Story } = defineMeta({
		title: 'Loading/Skeletons',
		component: ListSkeleton
	});

	interface Note {
		text: string;
		author: string;
	}
	const notes: Note[] = [
		{ text: 'Find the moth in relay 70', author: 'Grace Hopper' },
		{ text: 'Book the room for Thursday', author: 'Ada Lovelace' },
		{ text: 'Order more tape', author: 'You' }
	];

	const list = new FakeQuery<Note[]>();
	const listWithActions = new FakeQuery<Note[]>();
	const titles = new FakeQuery<Note[]>();
	const table = new FakeQuery<Note[]>();
	const waiting = new FakeQuery<Note[]>();

	const steady = (query: FakeQuery<Note[]>) => {
		return async ({ canvasElement }: { canvasElement: HTMLElement }) => {
			const section = within(canvasElement).getByRole('region', { name: 'Content' });
			await expectSteadyHeight(section, query, notes);
		};
	};
</script>

{#snippet listPair(query: FakeQuery<Note[]>, description: boolean, action: boolean)}
	<div class="grid max-w-2xl gap-gutter sm:grid-cols-2">
		{#each [{ title: 'Skeleton', query: waiting }, { title: 'Content', query }] as side (side.title)}
			<SlowSection title={side.title} query={side.query}>
				{#snippet skeleton()}<ListSkeleton {description} {action} />{/snippet}
				{#snippet children(items)}
					<Item.Group class="gap-2">
						{#each items as note (note.text)}
							<Item.Root variant="outline" size="sm" role="listitem">
								<Item.Content>
									<Item.Title>{note.text}</Item.Title>
									{#if description}<Item.Description>{note.author}</Item.Description>{/if}
								</Item.Content>
								{#if action}
									<Item.Actions>
										<Button variant="outline" size="sm" aria-label="Delete note: {note.text}">
											Delete
										</Button>
									</Item.Actions>
								{/if}
							</Item.Root>
						{/each}
					</Item.Group>
				{/snippet}
			</SlowSection>
		{/each}
	</div>
{/snippet}

<Story name="List" play={steady(list)}>
	{#snippet template()}{@render listPair(list, true, false)}{/snippet}
</Story>

<Story name="List with actions" play={steady(listWithActions)}>
	{#snippet template()}{@render listPair(listWithActions, true, true)}{/snippet}
</Story>

<Story name="List of titles" play={steady(titles)}>
	{#snippet template()}{@render listPair(titles, false, false)}{/snippet}
</Story>

<Story name="Table" play={steady(table)}>
	{#snippet template()}
		<div class="grid max-w-2xl gap-gutter">
			{#each [{ title: 'Skeleton', query: waiting }, { title: 'Content', query: table }] as side (side.title)}
				<SlowSection title={side.title} query={side.query}>
					{#snippet skeleton()}<TableSkeleton columns={['Note', 'Author']} rows={3} />{/snippet}
					{#snippet children(rows)}
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Note</Table.Head>
									<Table.Head>Author</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each rows as note (note.text)}
									<Table.Row>
										<Table.Cell>{note.text}</Table.Cell>
										<Table.Cell>{note.author}</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					{/snippet}
				</SlowSection>
			{/each}
		</div>
	{/snippet}
</Story>
