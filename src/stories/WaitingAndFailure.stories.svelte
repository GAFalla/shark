<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { navigating } from '$app/state';
	import AppShell from '#lib/components/app/app-shell.svelte';
	import Page from '#lib/components/page/page.svelte';
	import ListSkeleton from '#lib/components/loading/list-skeleton.svelte';
	import SlowSection from '#lib/components/loading/slow-section.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { FakeQuery } from './fake-query.svelte.ts';
	import PredictableChange from './waiting/PredictableChange.svelte';
	import TryASlowSection from './waiting/TryASlowSection.svelte';

	/**
	 * What people see while they wait and when something fails, with one story for each case in
	 * "Waiting and failure" in `AGENTS.md`. The guide on this page says when to use which.
	 */
	const { Story } = defineMeta({ title: 'Patterns/Waiting and failure' });

	const user = {
		name: 'Ada Tester',
		email: 'ada@example.com',
		isStaff: false,
		sections: ['/(app)', '/(app)/notes', '/(app)/members']
	};
	const workspaces = {
		list: [{ id: '01a23c2d-0000-7000-8000-00000000000a', name: 'Acme', current: true }],
		canCreate: true,
		leave: { canLeave: false, blocker: 'only-workspace' as const }
	};

	const tasks = ['Find the moth in relay 70', 'Book the room for Thursday', 'Order more tape'];
	const slow = new FakeQuery<string[]>();
	const failed = new FakeQuery<string[]>();
	failed.fail({ status: 500, message: 'Something went wrong.', reference: 'K7Q2-M9XD' });
	const updating = new FakeQuery<string[]>();
	updating.succeed(tasks);
	void updating.refresh();
</script>

{#snippet openTasks(query: FakeQuery<string[]>)}
	<div class="max-w-md">
		<SlowSection title="Open tasks" {query}>
			{#snippet skeleton()}<ListSkeleton description={false} />{/snippet}
			{#snippet children(list: string[])}
				<Item.Group class="gap-2">
					{#each list as task (task)}
						<Item.Root variant="outline" size="sm" role="listitem">
							<Item.Content><Item.Title>{task}</Item.Title></Item.Content>
						</Item.Root>
					{/each}
				</Item.Group>
			{/snippet}
		</SlowSection>
	</div>
{/snippet}

<Story
	name="Moving to another page"
	parameters={{
		layout: 'fullscreen',
		// In a frame of its own on the guide page: the other stories there would share `navigating`.
		docs: { story: { inline: false, height: '320px' } }
	}}
	beforeEach={() => {
		navigating.to = {
			url: new URL('http://localhost/'),
			params: {},
			route: { id: '/(app)' },
			scroll: null
		};
	}}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('status', { name: m.loading() })).toBeVisible();
		await expect(canvas.getByRole('heading', { name: 'Notes' })).toBeVisible();
	}}
>
	{#snippet template()}
		<AppShell {user} theme="system" {workspaces}>
			<Page
				title="Notes"
				description="The page they are leaving stays until the next one has its data."
			/>
		</AppShell>
	{/snippet}
</Story>

<Story
	name="Sending a form"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('button', { name: 'Creating…' })).toBeDisabled();
	}}
>
	{#snippet template()}
		<Button disabled>
			<Spinner role="presentation" aria-hidden="true" />
			Creating…
		</Button>
	{/snippet}
</Story>

<Story
	name="A predictable change"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Add one that fails' }));
		// There at once, before the server has answered.
		await expect(canvas.getByText('This one fails')).toBeVisible();
		await waitFor(() => expect(canvas.queryByText('This one fails')).toBeNull());
		await waitFor(() =>
			expect(screen.getByText('Could not add the note. Try again.')).toBeVisible()
		);
	}}
>
	{#snippet template()}<PredictableChange />{/snippet}
</Story>

<Story name="Nothing to show yet">
	{#snippet template()}
		<Empty.Root>
			<Empty.Header>
				<Empty.Media variant="icon"><StickyNoteIcon /></Empty.Media>
				<Empty.Title>No notes yet</Empty.Title>
				<Empty.Description>
					Notes you add here are shared with everyone in the workspace.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{/snippet}
</Story>

<Story name="One slow section">
	{#snippet template()}{@render openTasks(slow)}{/snippet}
</Story>

<Story name="One section failed">
	{#snippet template()}{@render openTasks(failed)}{/snippet}
</Story>

<Story name="Updating what is there">
	{#snippet template()}{@render openTasks(updating)}{/snippet}
</Story>

<Story name="Try it">
	{#snippet template()}<TryASlowSection />{/snippet}
</Story>
