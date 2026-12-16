<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { within } from 'storybook/test';
	import CardSkeleton from '#lib/components/loading/card-skeleton.svelte';
	import ListSkeleton from '#lib/components/loading/list-skeleton.svelte';
	import ProfileSkeleton from '#lib/components/loading/profile-skeleton.svelte';
	import SlowSection from '#lib/components/loading/slow-section.svelte';
	import TableSkeleton from '#lib/components/loading/table-skeleton.svelte';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { FakeQuery } from './fake-query.svelte.ts';
	import { expectSteadyHeight } from './steady-height.ts';

	/**
	 * The shapes a slow section can have while it loads. Each story shows the skeleton beside the
	 * content it stands in for, and checks that they are equally tall. If none fits, add one here,
	 * never on a single page.
	 */
	const { Story } = defineMeta({
		title: 'Loading/Skeletons',
		component: ListSkeleton,
		tags: ['autodocs']
	});

	interface Note {
		text: string;
		author: string;
	}
	const notes: Note[] = [
		{ text: 'Find the moth in relay 70', author: 'Grace Hopper' },
		{ text: 'Book the room', author: 'Ada Lovelace' },
		{ text: 'Order more tape', author: 'You' }
	];

	const list = new FakeQuery<Note[]>();
	const listWithActions = new FakeQuery<Note[]>();
	const people = new FakeQuery<Note[]>();
	const titles = new FakeQuery<Note[]>();
	const table = new FakeQuery<Note[]>();
	const waiting = new FakeQuery<Note[]>();

	interface Profile {
		name: string;
		initials: string;
		details: string[];
	}
	const grace = {
		name: 'Grace Hopper',
		initials: 'GH',
		details: ['Rear admiral, United States Navy', 'Joined in December 1943']
	};
	const profile = new FakeQuery<Profile>();
	const waitingProfile = new FakeQuery<Profile>();

	interface Project {
		name: string;
		owner: string;
		summary: string;
	}
	const projects: Project[] = [
		{
			name: 'Compiler',
			owner: 'Grace Hopper',
			summary:
				'Turns words people can read into instructions the machine can run, so that far more people can write programs for it.'
		},
		{
			name: 'Analytical engine',
			owner: 'Ada Lovelace',
			summary:
				'Notes on a machine that could do more than arithmetic, with the steps for working out a table of Bernoulli numbers.'
		}
	];
	const cards = new FakeQuery<Project[]>();
	const pictureCards = new FakeQuery<Project[]>();
	const waitingCards = new FakeQuery<Project[]>();

	const picture =
		"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%236b93b5'/%3E%3C/svg%3E";

	function steady<T>(query: FakeQuery<T>, data: T) {
		return async ({ canvasElement }: { canvasElement: HTMLElement }) => {
			const section = within(canvasElement).getByRole('region', { name: 'Content' });
			await expectSteadyHeight(section, query, data);
		};
	}

	interface ListParts {
		description?: boolean;
		avatar?: boolean;
		action?: boolean;
	}
</script>

{#snippet listPair(
	query: FakeQuery<Note[]>,
	{ description = true, avatar, action }: ListParts = {}
)}
	<div class="grid max-w-2xl gap-gutter sm:grid-cols-2">
		{#each [{ title: 'Skeleton', query: waiting }, { title: 'Content', query }] as side (side.title)}
			<SlowSection title={side.title} query={side.query}>
				{#snippet skeleton()}<ListSkeleton {description} {avatar} {action} />{/snippet}
				{#snippet children(items: Note[])}
					<Item.Group class="gap-2">
						{#each items as note (note.text)}
							<Item.Root variant="outline" size="sm" role="listitem">
								{#if avatar}
									<Item.Media>
										<Avatar.Root>
											<Avatar.Fallback>{note.author.slice(0, 1)}</Avatar.Fallback>
										</Avatar.Root>
									</Item.Media>
								{/if}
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

<Story name="List" play={steady(list, notes)}>
	{#snippet template()}{@render listPair(list)}{/snippet}
</Story>

<Story name="List with actions" play={steady(listWithActions, notes)}>
	{#snippet template()}{@render listPair(listWithActions, { action: true })}{/snippet}
</Story>

<Story name="List with avatars" play={steady(people, notes)}>
	{#snippet template()}{@render listPair(people, { avatar: true, action: true })}{/snippet}
</Story>

<Story name="List of titles" play={steady(titles, notes)}>
	{#snippet template()}{@render listPair(titles, { description: false })}{/snippet}
</Story>

<Story name="Table" play={steady(table, notes)}>
	{#snippet template()}
		<div class="grid max-w-2xl gap-gutter">
			{#each [{ title: 'Skeleton', query: waiting }, { title: 'Content', query: table }] as side (side.title)}
				<SlowSection title={side.title} query={side.query}>
					{#snippet skeleton()}<TableSkeleton columns={['Note', 'Author']} rows={3} />{/snippet}
					{#snippet children(rows: Note[])}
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

<Story name="Profile" play={steady(profile, grace)}>
	{#snippet template()}
		<div class="grid max-w-2xl gap-gutter sm:grid-cols-2">
			{#each [{ title: 'Skeleton', query: waitingProfile }, { title: 'Content', query: profile }] as side (side.title)}
				<SlowSection title={side.title} query={side.query}>
					{#snippet skeleton()}<ProfileSkeleton lines={2} />{/snippet}
					{#snippet children(person: Profile)}
						<div class="flex items-center gap-4">
							<Avatar.Root class="size-16">
								<Avatar.Fallback>{person.initials}</Avatar.Fallback>
							</Avatar.Root>
							<div class="grid flex-1 gap-1">
								<p class="text-subheading">{person.name}</p>
								{#each person.details as detail (detail)}
									<p class="text-body text-muted-foreground">{detail}</p>
								{/each}
							</div>
						</div>
					{/snippet}
				</SlowSection>
			{/each}
		</div>
	{/snippet}
</Story>

{#snippet cardPair(query: FakeQuery<Project[]>, image: boolean, action: boolean)}
	<div class="grid max-w-2xl gap-gutter">
		{#each [{ title: 'Skeleton', query: waitingCards }, { title: 'Content', query }] as side (side.title)}
			<SlowSection title={side.title} query={side.query}>
				{#snippet skeleton()}
					<div class="grid gap-stack sm:grid-cols-2">
						{#each { length: 2 }}<CardSkeleton {image} {action} />{/each}
					</div>
				{/snippet}
				{#snippet children(list: Project[])}
					<div class="grid gap-stack sm:grid-cols-2">
						{#each list as project (project.name)}
							<Card.Root>
								{#if image}
									<img src={picture} alt="" class="aspect-video w-full object-cover" />
								{/if}
								<Card.Header>
									<Card.Title>{project.name}</Card.Title>
									<Card.Description>{project.owner}</Card.Description>
								</Card.Header>
								<Card.Content>
									<p class="line-clamp-2 text-body">{project.summary}</p>
								</Card.Content>
								{#if action}
									<Card.Footer>
										<Button variant="outline" aria-label="Open {project.name}">Open</Button>
									</Card.Footer>
								{/if}
							</Card.Root>
						{/each}
					</div>
				{/snippet}
			</SlowSection>
		{/each}
	</div>
{/snippet}

<Story name="Cards" play={steady(cards, projects)}>
	{#snippet template()}{@render cardPair(cards, false, true)}{/snippet}
</Story>

<Story name="Cards with pictures" play={steady(pictureCards, projects)}>
	{#snippet template()}{@render cardPair(pictureCards, true, false)}{/snippet}
</Story>
