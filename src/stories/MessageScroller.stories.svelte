<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Marker from '#lib/components/ui/marker/index.js';
	import * as MessageScroller from '#lib/components/ui/message-scroller/index.js';
	import * as Message from '#lib/components/ui/message/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const { Story } = defineMeta({
		title: 'UI/Message scroller',
		component: MessageScroller.Root,
		tags: ['autodocs']
	});

	type ChatMessage = { id: string; from: 'person' | 'assistant'; text: string };

	const thread: ChatMessage[] = [
		{ id: 'm1', from: 'person', text: 'Can you help me plan the team offsite?' },
		{ id: 'm2', from: 'assistant', text: 'Of course. How many people, and which month?' },
		{ id: 'm3', from: 'person', text: 'Twelve people, some time in May.' },
		{
			id: 'm4',
			from: 'assistant',
			text: 'Three places within an hour of the office have room for twelve in May.'
		},
		{ id: 'm5', from: 'person', text: 'Which one costs least?' },
		{
			id: 'm6',
			from: 'assistant',
			text: 'The farmhouse in Kent: £1,800 for two nights, with meals.'
		},
		{ id: 'm7', from: 'person', text: 'Does it have a room big enough for workshops?' },
		{
			id: 'm8',
			from: 'assistant',
			text: 'Yes. The barn seats twenty, and has a projector and a whiteboard.'
		},
		{ id: 'm9', from: 'person', text: 'Book it for the second week of May, please.' },
		{
			id: 'm10',
			from: 'assistant',
			text: 'Done. I have held the 12th to the 14th and sent the details to the team.'
		}
	];

	const openings = [
		{ position: 'start', label: 'Opens at the start' },
		{ position: 'end', label: 'Opens at the end' },
		{ position: 'last-anchor', label: 'Opens at the last turn' }
	] as const;

	/** The viewport is scrolled as far as it goes toward `edge`. */
	function atEdge(viewport: HTMLElement, edge: 'start' | 'end') {
		const toEnd = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
		return edge === 'start' ? viewport.scrollTop <= 1 : toEnd <= 1;
	}

	/** `element` is in view, in the top half of the viewport. */
	function nearTop(element: HTMLElement, viewport: HTMLElement) {
		const top = element.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
		return top >= 0 && top < viewport.clientHeight / 2;
	}

	function scrollButton(canvasElement: HTMLElement, direction: 'start' | 'end') {
		const button = canvasElement.querySelector<HTMLElement>(
			`[data-slot=message-scroller-button][data-direction=${direction}]`
		);
		if (!button) throw new Error(`No scroll button toward the ${direction}`);
		return button;
	}
</script>

<script lang="ts">
	// "Sending messages": the conversation so far, and what is still to be sent.
	const live = $state(thread.slice(0, 6));
	let replying = $state(false);
	const nextQuestion = $derived(
		thread[live.length]?.from === 'person' ? thread[live.length] : null
	);

	function send() {
		const question = nextQuestion;
		const reply = thread[live.length + 1];
		if (!question || replying) return;
		live.push(question);
		replying = true;
		setTimeout(() => {
			live.push(reply);
			replying = false;
		}, 800);
	}

	// "Loading earlier messages": the first four are not loaded yet.
	const history = $state(thread.slice(4));
	const hasEarlier = $derived(history.length < thread.length);

	function loadEarlier() {
		history.unshift(...thread.slice(0, thread.length - history.length));
	}
</script>

{#snippet row(message: ChatMessage)}
	{#if message.from === 'person'}
		<Message.Root align="end">
			<Message.Content>
				<Bubble.Root>
					<Bubble.Content>{message.text}</Bubble.Content>
				</Bubble.Root>
			</Message.Content>
		</Message.Root>
	{:else}
		<Message.Root>
			<Message.Content>
				<Bubble.Root variant="muted">
					<Bubble.Content>{message.text}</Bubble.Content>
				</Bubble.Root>
			</Message.Content>
		</Message.Root>
	{/if}
{/snippet}

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// The viewport is a named region that can be focused and scrolled with the keyboard.
		const viewport = canvas.getByRole('region', { name: m.ui_message_scroller_label() });
		await expect(viewport).toHaveAttribute('tabindex', '0');
		// The transcript is a log: a screen reader announces rows as they are added.
		const log = within(viewport).getByRole('log');
		await expect(log).toHaveAttribute('aria-relevant', 'additions');

		// A saved conversation opens at its end, where only the button toward the start is offered.
		await waitFor(() => expect(atEdge(viewport, 'end')).toBe(true));
		const toStart = scrollButton(canvasElement, 'start');
		const toEnd = scrollButton(canvasElement, 'end');
		await waitFor(() => expect(toStart).toHaveAttribute('data-active', 'true'));
		await expect(toEnd).toHaveAttribute('data-active', 'false');
		// A button with nothing to scroll toward is out of the way of the keyboard.
		await expect(toEnd).toHaveAttribute('tabindex', '-1');
		await expect(toEnd).toHaveAttribute('inert');

		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(toStart).cursor).toBe('pointer');
		await userEvent.click(toStart);
		await waitFor(() => expect(atEdge(viewport, 'start')).toBe(true));
		await waitFor(() => expect(toEnd).toHaveAttribute('data-active', 'true'));
		await userEvent.click(toEnd);
		await waitFor(() => expect(atEdge(viewport, 'end')).toBe(true));
	}}
>
	{#snippet template()}
		<!-- The scroller fills its parent, so the parent sets the height. -->
		<div class="h-80 max-w-sm rounded-lg border border-border">
			<MessageScroller.Provider>
				<MessageScroller.Root>
					<MessageScroller.Viewport>
						<MessageScroller.Content class="p-4">
							<MessageScroller.Item>
								<Marker.Root variant="separator">
									<Marker.Content>Monday</Marker.Content>
								</Marker.Root>
							</MessageScroller.Item>
							{#each thread as message (message.id)}
								<MessageScroller.Item messageId={message.id}>
									{@render row(message)}
								</MessageScroller.Item>
							{/each}
						</MessageScroller.Content>
					</MessageScroller.Viewport>
					<MessageScroller.Button direction="start" />
					<MessageScroller.Button />
				</MessageScroller.Root>
			</MessageScroller.Provider>
		</div>
	{/snippet}
</Story>

<!-- What was just sent moves near the top, so the reply has room below it. A screen reader hears
	the reply once it is complete, not piece by piece. -->
<Story
	name="Sending messages"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const log = canvas.getByRole('log');
		const send = canvas.getByRole('button', { name: 'Send' });
		await expect(getComputedStyle(send).cursor).toBe('pointer');
		await userEvent.click(send);
		await expect(within(log).getByText(thread[6].text)).toBeInTheDocument();
		// While the reply is on its way the log is busy, so it is announced once it is complete.
		await expect(log).toHaveAttribute('aria-busy', 'true');
		await waitFor(() => expect(within(log).getByText(thread[7].text)).toBeInTheDocument());
		await expect(log).toHaveAttribute('aria-busy', 'false');
		// The new turn settles near the top of the viewport, with the reply below it.
		const viewport = canvas.getByRole('region', { name: m.ui_message_scroller_label() });
		const question = within(log).getByText(thread[6].text);
		await waitFor(() => expect(nearTop(question, viewport)).toBe(true));
	}}
>
	{#snippet template()}
		<MessageScroller.Provider autoScroll>
			<div class="flex max-w-sm flex-col gap-3">
				<div class="h-80 rounded-lg border border-border">
					<MessageScroller.Root>
						<MessageScroller.Viewport>
							<MessageScroller.Content class="p-4" aria-busy={replying}>
								{#each live as message (message.id)}
									<!-- Each of the person's messages starts a turn: it settles near the top. -->
									<MessageScroller.Item
										messageId={message.id}
										scrollAnchor={message.from === 'person'}
									>
										{@render row(message)}
									</MessageScroller.Item>
								{/each}
							</MessageScroller.Content>
						</MessageScroller.Viewport>
						<MessageScroller.Button />
					</MessageScroller.Root>
				</div>
				<!-- The status keeps its place and changes its text, so the change is announced. -->
				<Marker.Root role="status">
					{#if replying}
						<Marker.Icon><Spinner /></Marker.Icon>
						<Marker.Content class="shimmer">The assistant is typing…</Marker.Content>
					{/if}
				</Marker.Root>
				{#if nextQuestion}
					<div class="flex items-center gap-2 rounded-md border border-border p-2">
						<span class="flex-1 text-body text-muted-foreground">{nextQuestion.text}</span>
						<Button size="sm" onclick={send} disabled={replying}>Send</Button>
					</div>
				{/if}
			</div>
		</MessageScroller.Provider>
	{/snippet}
</Story>

<!-- The start suits a conversation to read through, the end one to carry on with, and the last
	turn one whose latest answer is long. -->
<Story
	name="Opening position"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const start = canvas.getByRole('region', { name: 'Opens at the start' });
		const end = canvas.getByRole('region', { name: 'Opens at the end' });
		const lastTurn = canvas.getByRole('region', { name: 'Opens at the last turn' });
		await waitFor(() => expect(atEdge(end, 'end')).toBe(true));
		await expect(atEdge(start, 'start')).toBe(true);
		// The last turn is the last message marked as an anchor: the person's last question.
		const question = within(lastTurn).getByText(thread[8].text);
		await waitFor(() => expect(nearTop(question, lastTurn)).toBe(true));
	}}
>
	{#snippet template()}
		<!-- Several scrollers on one page each need a name of their own. -->
		<div class="flex max-w-sm flex-col gap-6">
			{#each openings as { position, label } (position)}
				<div class="flex flex-col gap-2">
					<span class="text-caption text-muted-foreground">{label}</span>
					<div class="h-48 rounded-lg border border-border">
						<MessageScroller.Provider defaultScrollPosition={position}>
							<MessageScroller.Root>
								<MessageScroller.Viewport aria-label={label}>
									<MessageScroller.Content class="p-4">
										{#each thread as message (message.id)}
											<MessageScroller.Item
												messageId={message.id}
												scrollAnchor={message.from === 'person'}
											>
												{@render row(message)}
											</MessageScroller.Item>
										{/each}
									</MessageScroller.Content>
								</MessageScroller.Viewport>
								<MessageScroller.Button direction="start" />
								<MessageScroller.Button />
							</MessageScroller.Root>
						</MessageScroller.Provider>
					</div>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>

<!-- Earlier messages arrive above, and what the person was reading stays where it was. -->
<Story
	name="Loading earlier messages"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const viewport = canvas.getByRole('region', { name: m.ui_message_scroller_label() });
		await waitFor(() => expect(atEdge(viewport, 'end')).toBe(true));
		// The reader scrolls up to the oldest loaded message and asks for more.
		// The scroller notes the reader's place when it hears of the scroll. A browser reports one a
		// moment later, which on a busy machine is after the click below, so the test reports it.
		await fireEvent.scroll(viewport, { target: { scrollTop: 0 } });
		const oldest = within(viewport).getByText(thread[4].text);
		const before = oldest.getBoundingClientRect().top;
		const load = canvas.getByRole('button', { name: 'Load earlier messages' });
		await expect(getComputedStyle(load).cursor).toBe('pointer');
		await userEvent.click(load);
		await expect(within(viewport).getByText(thread[0].text)).toBeInTheDocument();
		// The earlier messages arrive above, and what the reader was looking at stays put.
		await waitFor(() =>
			expect(Math.abs(oldest.getBoundingClientRect().top - before)).toBeLessThanOrEqual(1)
		);
		await expect(viewport.scrollTop).toBeGreaterThan(0);
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-3">
			<!-- The control sits outside the transcript. The scroller recognises a prepend by its old
			     first row moving down, so that row must be a message, not the control. -->
			<Button variant="outline" size="sm" class="self-center" onclick={loadEarlier}>
				{hasEarlier ? 'Load earlier messages' : 'All messages are loaded'}
			</Button>
			<div class="h-80 rounded-lg border border-border">
				<MessageScroller.Provider>
					<MessageScroller.Root>
						<MessageScroller.Viewport>
							<MessageScroller.Content class="p-4">
								{#each history as message (message.id)}
									<MessageScroller.Item messageId={message.id}>
										{@render row(message)}
									</MessageScroller.Item>
								{/each}
							</MessageScroller.Content>
						</MessageScroller.Viewport>
						<MessageScroller.Button />
					</MessageScroller.Root>
				</MessageScroller.Provider>
			</div>
		</div>
	{/snippet}
</Story>
