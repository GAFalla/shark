<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import RefreshCcwIcon from '@lucide/svelte/icons/refresh-ccw';
	import ThumbsDownIcon from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUpIcon from '@lucide/svelte/icons/thumbs-up';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Marker from '#lib/components/ui/marker/index.js';
	import * as Message from '#lib/components/ui/message/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const { Story } = defineMeta({
		title: 'UI/Message',
		component: Message.Root,
		tags: ['autodocs']
	});

	// Cleared at the start of its play function, so a rerun counts from zero.
	const copyAnswer = fn();

	type ChatMessage = { id: string; from: 'person' | 'assistant'; text: string };

	const question = 'Can you find the receipt for the March invoice?';
	const answer =
		'There is no receipt yet. The invoice was paid on the 14th, so I can send one now.';
</script>

<script lang="ts">
	const chat = $state<ChatMessage[]>([
		{ id: '1', from: 'assistant', text: 'Hello Grace. What would you like to look at?' }
	]);
	let typing = $state(false);
	const sent = $derived(chat.some((message) => message.text === question));

	function send() {
		chat.push({ id: '2', from: 'person', text: question });
		typing = true;
		setTimeout(() => {
			chat.push({ id: '3', from: 'assistant', text: answer });
			typing = false;
		}, 600);
	}
</script>

{#snippet personAvatar()}
	<!-- The initials stand for the name, so the avatar is an image named after the person. -->
	<Message.Avatar>
		<Avatar.Root role="img" aria-label="Grace Hopper">
			<Avatar.Fallback>GH</Avatar.Fallback>
		</Avatar.Root>
	</Message.Avatar>
{/snippet}

{#snippet assistantAvatar()}
	<Message.Avatar>
		<Avatar.Root role="img" aria-label="Assistant">
			<Avatar.Fallback>AI</Avatar.Fallback>
		</Avatar.Root>
	</Message.Avatar>
{/snippet}

<Story name="Conversation">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-6">
			<Message.Root align="end">
				{@render personAvatar()}
				<Message.Content>
					<Bubble.Root>
						<Bubble.Content>Did the March invoice go out?</Bubble.Content>
					</Bubble.Root>
				</Message.Content>
			</Message.Root>
			<Message.Root>
				{@render assistantAvatar()}
				<Message.Content>
					<Bubble.Root variant="muted">
						<Bubble.Content>It went out twice: the first one bounced.</Bubble.Content>
					</Bubble.Root>
				</Message.Content>
			</Message.Root>
			<Message.Root align="end">
				{@render personAvatar()}
				<Message.Content>
					<Bubble.Root>
						<Bubble.Content>Was it paid?</Bubble.Content>
					</Bubble.Root>
					<!-- With a footer, the avatar moves up to stay level with the bubble. -->
					<Message.Footer>Read</Message.Footer>
				</Message.Content>
			</Message.Root>
			<Message.Root>
				{@render assistantAvatar()}
				<Message.Content>
					<Bubble.Group>
						<Bubble.Root variant="muted">
							<Bubble.Content>Yes, on the 14th.</Bubble.Content>
						</Bubble.Root>
						<Bubble.Root variant="muted">
							<Bubble.Content>The customer has asked for one receipt covering both.</Bubble.Content>
						</Bubble.Root>
					</Bubble.Group>
				</Message.Content>
			</Message.Root>
		</div>
	{/snippet}
</Story>

<Story name="Group">
	{#snippet template()}
		<!-- Consecutive messages from one sender. The earlier ones get an empty avatar, so their
		     bubbles line up with the last one's. -->
		<Message.Group class="max-w-sm">
			<Message.Root>
				<Message.Avatar />
				<Message.Content>
					<Bubble.Root variant="muted">
						<Bubble.Content>I read the three notes from last week.</Bubble.Content>
					</Bubble.Root>
				</Message.Content>
			</Message.Root>
			<Message.Root>
				{@render assistantAvatar()}
				<Message.Content>
					<Bubble.Root variant="muted">
						<Bubble.Content>Two of them are about the March invoice.</Bubble.Content>
					</Bubble.Root>
				</Message.Content>
			</Message.Root>
		</Message.Group>
	{/snippet}
</Story>

<Story name="Header and footer">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-8">
			<Message.Root>
				<Message.Content>
					<Message.Header>Ada Lovelace</Message.Header>
					<Bubble.Root variant="muted">
						<Bubble.Content>I have checked the figures again.</Bubble.Content>
					</Bubble.Root>
				</Message.Content>
			</Message.Root>
			<Message.Root align="end">
				<Message.Content>
					<Message.Header>Grace Hopper</Message.Header>
					<Bubble.Root>
						<Bubble.Content>Thank you. Send them to the team when you can.</Bubble.Content>
					</Bubble.Root>
					<Message.Footer>Read yesterday</Message.Footer>
				</Message.Content>
			</Message.Root>
			<!-- With a ghost bubble, the header and footer lose their inset to line up with the text. -->
			<Message.Root>
				<Message.Content>
					<Message.Header>Assistant</Message.Header>
					<Bubble.Root variant="ghost">
						<Bubble.Content>
							The figures match the bank statement for every month except March, where one payment
							was entered twice.
						</Bubble.Content>
					</Bubble.Root>
					<Message.Footer>Answered in 4 seconds</Message.Footer>
				</Message.Content>
			</Message.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Actions"
	play={async ({ canvasElement }) => {
		copyAnswer.mockClear();
		const canvas = within(canvasElement);
		const copy = canvas.getByRole('button', { name: 'Copy' });
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(copy).cursor).toBe('pointer');
		await userEvent.click(copy);
		await expect(copyAnswer).toHaveBeenCalledOnce();
		await expect(canvas.getByRole('button', { name: 'Send again' })).toBeVisible();
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-8">
			<Message.Root>
				<Message.Content>
					<Bubble.Root variant="muted">
						<Bubble.Content>The receipt is ready to send.</Bubble.Content>
					</Bubble.Root>
					<!-- Icon-only actions are named with aria-label. -->
					<Message.Footer>
						<Button variant="ghost" size="icon" aria-label="Copy" onclick={copyAnswer}>
							<CopyIcon />
						</Button>
						<Button variant="ghost" size="icon" aria-label="Good answer">
							<ThumbsUpIcon />
						</Button>
						<Button variant="ghost" size="icon" aria-label="Bad answer">
							<ThumbsDownIcon />
						</Button>
					</Message.Footer>
				</Message.Content>
			</Message.Root>
			<Message.Root align="end">
				<Message.Content>
					<Bubble.Root>
						<Bubble.Content>Send it to the customer, please.</Bubble.Content>
					</Bubble.Root>
					<Message.Footer class="gap-2">
						<span class="font-normal text-destructive">Not sent</span>
						<Button variant="ghost" size="icon-xs" aria-label="Send again">
							<RefreshCcwIcon />
						</Button>
					</Message.Footer>
				</Message.Content>
			</Message.Root>
		</div>
	{/snippet}
</Story>

<!-- For messages that arrive while people watch. They go in a `log`, so a screen reader reads
	each one as it arrives, and "typing" goes in a `status`. -->
<Story
	name="Live conversation"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// New messages are added to a log, which a screen reader announces as they arrive.
		const log = canvas.getByRole('log', { name: 'Conversation with the assistant' });
		const status = canvas.getByRole('status');
		const send = canvas.getByRole('button', { name: 'Send' });
		await expect(getComputedStyle(send).cursor).toBe('pointer');
		await userEvent.click(send);
		await expect(within(log).getByText(question)).toBeVisible();
		// The status region stays in place and changes its text, so the change is announced.
		await waitFor(() => expect(status).toHaveTextContent('The assistant is typing…'));
		await waitFor(() => expect(within(log).getByText(answer)).toBeVisible());
		await expect(status).toHaveTextContent('');
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-4">
			<div role="log" aria-label="Conversation with the assistant" class="flex flex-col gap-6">
				{#each chat as message (message.id)}
					{#if message.from === 'person'}
						<Message.Root align="end">
							{@render personAvatar()}
							<Message.Content>
								<Bubble.Root>
									<Bubble.Content>{message.text}</Bubble.Content>
								</Bubble.Root>
							</Message.Content>
						</Message.Root>
					{:else}
						<Message.Root>
							{@render assistantAvatar()}
							<Message.Content>
								<Bubble.Root variant="muted">
									<Bubble.Content>{message.text}</Bubble.Content>
								</Bubble.Root>
							</Message.Content>
						</Message.Root>
					{/if}
				{/each}
			</div>
			<Marker.Root role="status">
				{#if typing}
					<Marker.Icon><Spinner /></Marker.Icon>
					<Marker.Content class="shimmer">The assistant is typing…</Marker.Content>
				{/if}
			</Marker.Root>
			{#if !sent}
				<div class="flex items-center gap-2 rounded-md border border-border p-2">
					<span class="flex-1 text-body text-muted-foreground">{question}</span>
					<Button size="sm" onclick={send}>Send</Button>
				</div>
			{/if}
		</div>
	{/snippet}
</Story>
