<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import Fact from '#lib/components/page/fact.svelte';
	import FactList from '#lib/components/page/fact-list.svelte';
	import Page from '#lib/components/page/page.svelte';
	import PageSection from '#lib/components/page/page-section.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Item from '#lib/components/ui/item/index.js';

	/**
	 * The four kinds of page the app is made of, and how each is arranged on a computer and on a
	 * phone. The guide on this page says which to use.
	 */
	const { Story } = defineMeta({
		title: 'Patterns/Page layouts',
		parameters: { layout: 'fullscreen' }
	});

	const projects = [
		{ name: 'Move the library catalogue', about: 'Grace Hopper, due 12 January' },
		{ name: 'Replace the reading room lamps', about: 'Alan Turing, due 3 February' },
		{ name: 'Count the punched cards', about: 'Ada Lovelace, no date' }
	];
	const tasks = ['Export the old records', 'Agree the new shelf marks', 'Print the labels'];

	/** Nothing is wider than the page, so it never scrolls sideways. */
	async function fitsItsWidth(canvasElement: HTMLElement) {
		await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
		for (const page of canvasElement.querySelectorAll('.\\@container')) {
			await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
		}
	}
</script>

{#snippet list()}
	<Page title="Projects" description="What everyone in Acme is working on.">
		<form class="grid gap-field">
			<FormField label="New project">
				{#snippet control(attributes)}<Input {...attributes} autocomplete="off" />{/snippet}
			</FormField>
			<Button type="button" class="justify-self-start">Add project</Button>
		</form>
		<Item.Group class="gap-2">
			{#each projects as project (project.name)}
				<Item.Root variant="outline" size="sm" role="listitem">
					<Item.Content>
						<Item.Title>{project.name}</Item.Title>
						<Item.Description>{project.about}</Item.Description>
					</Item.Content>
					<Item.Actions>
						<Button variant="outline" size="sm" aria-label="Open {project.name}">Open</Button>
					</Item.Actions>
				</Item.Root>
			{/each}
		</Item.Group>
	</Page>
{/snippet}

{#snippet details()}
	<Page title="Move the library catalogue" back={{ label: 'Projects', href: '#projects' }}>
		{#snippet status()}<Badge variant="secondary">In progress</Badge>{/snippet}
		{#snippet actions()}
			<Button>Finish</Button>
			<Button variant="outline">Edit</Button>
			<Button variant="outline" size="icon" aria-label="More actions"><EllipsisIcon /></Button>
		{/snippet}
		<FactList>
			<Fact label="Owner">Grace Hopper</Fact>
			<Fact label="Due">12 January 2027</Fact>
			<Fact label="About">
				Every record moves to the new catalogue, with its old shelf mark kept beside the new one.
			</Fact>
		</FactList>
		<PageSection title="Tasks" description="What is left to do.">
			{#snippet actions()}<Button variant="outline" size="sm">Add task</Button>{/snippet}
			<Item.Group class="gap-2">
				{#each tasks as task (task)}
					<Item.Root variant="outline" size="sm" role="listitem">
						<Item.Content><Item.Title>{task}</Item.Title></Item.Content>
					</Item.Root>
				{/each}
			</Item.Group>
		</PageSection>
	</Page>
{/snippet}

{#snippet overview()}
	<Page title="Acme" description="The latest in this workspace, and who is in it.">
		<PageSection title="Latest projects">
			{#snippet actions()}<Button variant="outline" size="sm">See all projects</Button>{/snippet}
			<Item.Group class="gap-2">
				{#each projects as project (project.name)}
					<Item.Root variant="outline" size="sm" role="listitem">
						<Item.Content>
							<Item.Title>{project.name}</Item.Title>
							<Item.Description>{project.about}</Item.Description>
						</Item.Content>
					</Item.Root>
				{/each}
			</Item.Group>
		</PageSection>
		<PageSection title="Members">
			{#snippet actions()}<Button variant="outline" size="sm">See all members</Button>{/snippet}
			<Item.Group class="gap-2">
				{#each [['Grace Hopper', 'Owner'], ['Alan Turing', 'Member']] as [name, role] (name)}
					<Item.Root variant="outline" size="sm" role="listitem">
						<Item.Content><Item.Title>{name}</Item.Title></Item.Content>
						<Item.Actions>
							<Badge variant={role === 'Owner' ? 'default' : 'outline'}>{role}</Badge>
						</Item.Actions>
					</Item.Root>
				{/each}
			</Item.Group>
		</PageSection>
	</Page>
{/snippet}

{#snippet settings()}
	<Page title="Workspace settings" description="Only owners and admins can change these.">
		<Item.Group class="gap-2">
			{#each [['Name', 'Acme'], ['Time zone', 'London']] as [name, value] (name)}
				<Item.Root variant="outline" role="listitem">
					<Item.Content>
						<Item.Title>{name}</Item.Title>
						<Item.Description>{value}</Item.Description>
					</Item.Content>
					<Item.Actions>
						<Button variant="outline" size="sm" aria-label="Change {name}">Change</Button>
					</Item.Actions>
				</Item.Root>
			{/each}
			<Item.Root variant="outline" role="listitem">
				<Item.Content>
					<Item.Title>Delete workspace</Item.Title>
					<Item.Description>Everything in it is deleted. This cannot be undone.</Item.Description>
				</Item.Content>
				<Item.Actions>
					<Button variant="destructive" size="sm">Delete workspace</Button>
				</Item.Actions>
			</Item.Root>
		</Item.Group>
	</Page>
{/snippet}

<!-- For many things of one kind. What adds to the list comes above it, so that it stays in reach
	however long the list gets, and what was added appears beside it. -->
<Story name="A list" play={({ canvasElement }) => fitsItsWidth(canvasElement)}>
	{#snippet template()}{@render list()}{/snippet}
</Story>

<!-- For one thing. Its name is the title, with a way back to its list above, and what can be done
	to it beside. Its details come first, then a section for each kind of thing that belongs to it. -->
<Story
	name="One thing"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(
			'Move the library catalogue'
		);
		await expect(canvas.getByRole('link', { name: 'Projects' })).toBeVisible();
		// The name and its value are on one line.
		const owner = canvas.getByText('Owner').getBoundingClientRect();
		const value = canvas.getByText('Grace Hopper').getBoundingClientRect();
		await expect(value.top).toBe(owner.top);
		await fitsItsWidth(canvasElement);
	}}
>
	{#snippet template()}{@render details()}{/snippet}
</Story>

<!-- For the workspace as a whole: the home page. What is waiting for them first, then a section for
	each part of the app they can open, with its newest few and the way to the rest. It only points
	the way: things are done on those pages. -->
<Story
	name="An overview"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		for (const section of canvas.getAllByRole('region')) {
			await expect(within(section).getByRole('button', { name: /^See all/ })).toBeVisible();
		}
		await fitsItsWidth(canvasElement);
	}}
>
	{#snippet template()}{@render overview()}{/snippet}
</Story>

<!-- For what is set once and seldom changed. Each row shows what is saved, and its button opens a
	dialog to change it. What deletes everything comes last. -->
<Story name="Settings" play={({ canvasElement }) => fitsItsWidth(canvasElement)}>
	{#snippet template()}{@render settings()}{/snippet}
</Story>

<!-- On a phone, the actions go under the title, and each value under its name. Nothing is left
	out. -->
<Story
	name="One thing on a phone"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const title = canvas.getByRole('heading', { level: 1 }).getBoundingClientRect();
		const finish = canvas.getByRole('button', { name: 'Finish' }).getBoundingClientRect();
		await expect(finish.top).toBeGreaterThanOrEqual(title.bottom);
		const owner = canvas.getByText('Owner').getBoundingClientRect();
		const value = canvas.getByText('Grace Hopper').getBoundingClientRect();
		await expect(value.top).toBeGreaterThanOrEqual(owner.bottom);
		await fitsItsWidth(canvasElement);
	}}
>
	{#snippet template()}<div class="max-w-sm">{@render details()}</div>{/snippet}
</Story>

<Story name="A list on a phone" play={({ canvasElement }) => fitsItsWidth(canvasElement)}>
	{#snippet template()}<div class="max-w-sm">{@render list()}</div>{/snippet}
</Story>
