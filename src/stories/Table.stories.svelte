<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Table from '#lib/components/ui/table/index.js';

	const { Story } = defineMeta({
		title: 'UI/Table',
		component: Table.Root,
		tags: ['autodocs']
	});

	const people = [
		{ name: 'Ada Lovelace', email: 'ada@example.com', role: 'Owner' },
		{ name: 'Grace Hopper', email: 'grace@example.com', role: 'Admin' },
		{ name: 'Alan Turing', email: 'alan@example.com', role: 'Member' }
	];
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const table = within(canvasElement).getByRole('table');
		await expect(within(table).getAllByRole('row')).toHaveLength(people.length + 2);
	}}
>
	{#snippet template()}
		<Table.Root>
			<Table.Caption>Everyone in the workspace.</Table.Caption>
			<Table.Header>
				<Table.Row>
					<Table.Head>Name</Table.Head>
					<Table.Head>Email</Table.Head>
					<Table.Head>Role</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each people as person (person.email)}
					<Table.Row>
						<Table.Cell class="font-medium">{person.name}</Table.Cell>
						<Table.Cell class="text-muted-foreground">{person.email}</Table.Cell>
						<Table.Cell><Badge variant="outline">{person.role}</Badge></Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
			<Table.Footer>
				<Table.Row>
					<Table.Cell colspan={3}>3 people</Table.Cell>
				</Table.Row>
			</Table.Footer>
		</Table.Root>
	{/snippet}
</Story>
