<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';

	const { Story } = defineMeta({
		title: 'UI/Bubble',
		component: Bubble.Root,
		tags: ['autodocs']
	});

	// Each story has its own spy, cleared at the start of its play function.
	const confirmSend = fn();
	const pickSuggestion = fn();

	const variants = [
		'default',
		'secondary',
		'muted',
		'tinted',
		'outline',
		'ghost',
		'destructive'
	] as const;
	const sides = ['top', 'bottom'] as const;
	const aligns = ['start', 'end'] as const;
</script>

<script lang="ts">
	let showAll = $state(false);
</script>

<Story
	name="Variants"
	play={async ({ canvasElement }) => {
		// Every bubble but ghost is filled in both themes. The tinted one mixes its colour from
		// --primary at run time, which a browser drops without a word if it cannot work it out.
		for (const variant of variants) {
			const content = within(canvasElement).getByText(`This is the ${variant} bubble.`);
			const filled = getComputedStyle(content).backgroundColor !== 'rgba(0, 0, 0, 0)';
			await expect({ variant, filled }).toEqual({ variant, filled: variant !== 'ghost' });
		}
	}}
>
	{#snippet template()}
		<!-- Colour alone does not say who is speaking: alignment and the text do too. -->
		<div class="flex max-w-sm flex-col gap-6">
			{#each variants as variant, index (variant)}
				<Bubble.Root {variant} align={index % 2 === 0 ? 'start' : 'end'}>
					<Bubble.Content>This is the {variant} bubble.</Bubble.Content>
				</Bubble.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Alignment">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-6">
			<Bubble.Root variant="muted">
				<Bubble.Content>Start is the default: use it for the other person.</Bubble.Content>
			</Bubble.Root>
			<Bubble.Root align="end">
				<Bubble.Content>End is for your own messages.</Bubble.Content>
			</Bubble.Root>
		</div>
	{/snippet}
</Story>

<Story name="Group">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-6">
			<Bubble.Root variant="muted">
				<Bubble.Content>Which invoice do you mean?</Bubble.Content>
			</Bubble.Root>
			<!-- A group stacks a run of bubbles from one sender; each bubble keeps its own align. -->
			<Bubble.Group>
				<Bubble.Root align="end">
					<Bubble.Content>The one for March.</Bubble.Content>
				</Bubble.Root>
				<Bubble.Root align="end">
					<Bubble.Content>It was sent twice, I think.</Bubble.Content>
				</Bubble.Root>
			</Bubble.Group>
		</div>
	{/snippet}
</Story>

<Story
	name="Reactions"
	play={async ({ canvasElement }) => {
		// A row of emoji is read once, by its label, not glyph by glyph.
		const reaction = within(canvasElement).getByRole('img', {
			name: 'Reactions: thumbs up, party popper and 2 more'
		});
		await expect(reaction).toBeVisible();
	}}
>
	{#snippet template()}
		<!-- Reactions overlap the bubble's edge, so rows need room between them. -->
		<div class="flex max-w-sm flex-col gap-12 py-6">
			{#each sides as side (side)}
				{#each aligns as align (align)}
					<Bubble.Root variant="muted" align={align === 'start' ? 'end' : 'start'}>
						<Bubble.Content>Reactions on the {side}, at the {align}.</Bubble.Content>
						<Bubble.Reactions {side} {align} role="img" aria-label="Reaction: thumbs up">
							<span>👍</span>
						</Bubble.Reactions>
					</Bubble.Root>
				{/each}
			{/each}
			<Bubble.Root>
				<Bubble.Content>The March invoice is paid.</Bubble.Content>
				<Bubble.Reactions role="img" aria-label="Reactions: thumbs up, party popper and 2 more">
					<span>👍</span>
					<span>🎉</span>
					<span>+2</span>
				</Bubble.Reactions>
			</Bubble.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Reaction buttons"
	play={async ({ canvasElement }) => {
		confirmSend.mockClear();
		const button = within(canvasElement).getByRole('button', { name: 'Yes, send it' });
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(button).cursor).toBe('pointer');
		await userEvent.click(button);
		await expect(confirmSend).toHaveBeenCalledOnce();
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-12 py-6">
			<Bubble.Root variant="destructive">
				<Bubble.Content>Send the receipt to the customer now?</Bubble.Content>
				<Bubble.Reactions>
					<Button variant="ghost" size="xs" onclick={confirmSend}>Yes, send it</Button>
				</Bubble.Reactions>
			</Bubble.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Links and buttons"
	play={async ({ canvasElement }) => {
		pickSuggestion.mockClear();
		const canvas = within(canvasElement);
		const suggestion = canvas.getByRole('button', { name: 'I forgot my password' });
		await expect(getComputedStyle(suggestion).cursor).toBe('pointer');
		await userEvent.click(suggestion);
		await expect(pickSuggestion).toHaveBeenCalledOnce();
		await expect(suggestion).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await expect(pickSuggestion).toHaveBeenCalledTimes(2);
		await expect(canvas.getByRole('button', { name: 'Talk to a person' })).toBeDisabled();
		const link = canvas.getByRole('link', { name: 'Read the help page on invoices' });
		await expect(getComputedStyle(link).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-6">
			<Bubble.Root variant="muted">
				<Bubble.Content>How can I help you today?</Bubble.Content>
			</Bubble.Root>
			<!-- With onclick the whole bubble is a button. The child snippet makes it a link. -->
			<Bubble.Group>
				<Bubble.Root variant="tinted" align="end">
					<Bubble.Content onclick={pickSuggestion}>I forgot my password</Bubble.Content>
				</Bubble.Root>
				<Bubble.Root variant="tinted" align="end">
					<Bubble.Content onclick={pickSuggestion} disabled>Talk to a person</Bubble.Content>
				</Bubble.Root>
				<Bubble.Root variant="outline" align="end">
					<Bubble.Content>
						{#snippet child({ props })}
							<a href="#invoices" {...props}>Read the help page on invoices</a>
						{/snippet}
					</Bubble.Content>
				</Bubble.Root>
			</Bubble.Group>
		</div>
	{/snippet}
</Story>

<Story
	name="Show more"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole('button', { name: 'Show more' });
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(canvas.queryByText(/nobody has sent yet/)).not.toBeVisible();
		await userEvent.click(trigger);
		await waitFor(() => expect(canvas.getByText(/nobody has sent yet/)).toBeVisible());
		await expect(trigger).toHaveAccessibleName('Show less');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-6">
			<Bubble.Root variant="muted" align="end">
				<Bubble.Content>What happened with the March invoice?</Bubble.Content>
			</Bubble.Root>
			<Bubble.Root variant="muted">
				<Bubble.Content>
					<Collapsible.Root bind:open={showAll} class="flex flex-col gap-2">
						<p>
							I read the three notes from last week. The invoice for March was sent twice, because
							the first one bounced.
						</p>
						<Collapsible.Content>
							<p>
								The second one was paid on the 14th. Nothing is outstanding, but the customer asked
								for one receipt covering both, which nobody has sent yet.
							</p>
						</Collapsible.Content>
						<Collapsible.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="link" class="h-auto gap-1 p-0 text-muted-foreground">
									{showAll ? 'Show less' : 'Show more'}
									<ChevronDownIcon
										aria-hidden="true"
										class={[showAll && 'rotate-180', 'transition-transform']}
									/>
								</Button>
							{/snippet}
						</Collapsible.Trigger>
					</Collapsible.Root>
				</Bubble.Content>
			</Bubble.Root>
		</div>
	{/snippet}
</Story>
