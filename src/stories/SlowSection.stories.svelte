<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { tick } from 'svelte';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import ListSkeleton from '#lib/components/loading/list-skeleton.svelte';
	import SlowSection from '#lib/components/loading/slow-section.svelte';
	import * as Item from '#lib/components/ui/item/index.js';
	import { FakeQuery } from './fake-query.svelte.ts';
	import { expectSteadyHeight } from './steady-height.ts';

	const { Story } = defineMeta({
		title: 'Loading/Slow section',
		component: SlowSection,
		tags: ['autodocs'],
		// Each story has a frame of its own on the docs page: its test is what brings it to the state it shows.
		parameters: { docs: { story: { inline: false, height: '320px' } } }
	});

	const january = ['Find the moth in relay 70', 'Book the room for Thursday', 'Order more tape'];
	const february = ['Write up the compiler', 'Reply to Ada', 'Count the cards'];
	const unexpected = { status: 500, message: 'Something went wrong.', reference: 'K7Q2-M9XD' };

	const loading = new FakeQuery<string[]>();
	const loaded = new FakeQuery<string[]>();
	const failed = new FakeQuery<string[]>();
	const updating = new FakeQuery<string[]>();
	const updateFailed = new FakeQuery<string[]>();

	// A report with a month to choose: each month is a query of its own.
	const months = { january: new FakeQuery<string[]>(), february: new FakeQuery<string[]>() };
	let month = $state<keyof typeof months>('january');
</script>

{#snippet tasks(query: FakeQuery<string[]>)}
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
	name="Loading"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('heading', { name: 'Open tasks' })).toBeVisible();
		await expect(canvas.getByRole('status')).toHaveTextContent(
			m.section_loading({ section: 'Open tasks' })
		);
		// The skeleton says nothing to a screen reader: the status does.
		await expect(canvas.queryByRole('list')).toBeNull();
	}}
>
	{#snippet template()}{@render tasks(loading)}{/snippet}
</Story>

<Story
	name="Loaded"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expectSteadyHeight(canvas.getByRole('region', { name: 'Open tasks' }), loaded, january);
		await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
		await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
	}}
>
	{#snippet template()}{@render tasks(loaded)}{/snippet}
</Story>

<Story
	name="Failed"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		failed.reset();
		failed.fail(unexpected);
		await waitFor(() =>
			expect(canvas.getByRole('status')).toHaveTextContent(
				m.section_failed({ section: 'Open tasks' })
			)
		);
		await expect(canvas.getByText(/quote the reference K7Q2-M9XD/)).toBeVisible();
	}}
>
	{#snippet template()}{@render tasks(failed)}{/snippet}
</Story>

<!-- The message stays where it is until there is an answer. The button goes when the content comes,
	so the focus moves to the section, and the keyboard carries on from there. -->
<Story
	name="Trying again"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		failed.reset();
		failed.fail(unexpected);
		await userEvent.click(await canvas.findByRole('button', { name: m.section_retry() }));
		await expect(failed.loading).toBe(true);
		await expect(canvas.getByRole('button', { name: m.section_retry() })).toBeVisible();
		failed.succeed(january);
		await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(3));
		await waitFor(() => expect(canvas.getByRole('region', { name: 'Open tasks' })).toHaveFocus());
	}}
>
	{#snippet template()}{@render tasks(failed)}{/snippet}
</Story>

<!-- What is there stays while it is fetched again, so people can go on reading and nothing
	moves. -->
<Story
	name="Updating"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const section = canvas.getByRole('region', { name: 'Open tasks' });
		updating.succeed(january);
		await tick();
		const before = section.getBoundingClientRect().height;

		void updating.refresh();
		await waitFor(() => expect(canvas.getByText(m.section_updating())).toBeVisible());
		// What was there stays, and nothing moves.
		await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
		await expect(section.getBoundingClientRect().height).toBe(before);
	}}
>
	{#snippet template()}{@render tasks(updating)}{/snippet}
</Story>

<!-- Old information is more use than none, so it stays, with a note that it may be out of date. -->
<Story
	name="Update failed"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		updateFailed.succeed(january);
		updateFailed.fail({ status: 502, message: 'Bad Gateway' });
		await waitFor(() =>
			expect(canvas.getByRole('status')).toHaveTextContent(m.section_update_failed())
		);
		await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
		await expect(canvas.getByRole('button', { name: m.section_retry() })).toBeVisible();
		// Text from a proxy in front of the app is not shown.
		await expect(canvas.queryByText(/Bad Gateway/)).toBeNull();
	}}
>
	{#snippet template()}{@render tasks(updateFailed)}{/snippet}
</Story>

<!-- Asking for something else, such as another month, keeps what is there until the answer comes.
	If it fails, what is there goes, because it is not what was asked for. -->
<Story
	name="Other data"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		month = 'january';
		months.january.succeed(january);
		months.february.reset();
		await waitFor(() => expect(canvas.getByText('Order more tape')).toBeVisible());

		month = 'february';
		await waitFor(() => expect(canvas.getByText(m.section_updating())).toBeVisible());
		await expect(canvas.getByText('Order more tape')).toBeVisible();

		months.february.fail(unexpected);
		await waitFor(() => expect(canvas.queryByText('Order more tape')).toBeNull());
		await expect(canvas.getByRole('button', { name: m.section_retry() })).toBeVisible();

		months.february.succeed(february);
		await waitFor(() => expect(canvas.getByText('Reply to Ada')).toBeVisible());
	}}
>
	{#snippet template()}{@render tasks(months[month])}{/snippet}
</Story>
