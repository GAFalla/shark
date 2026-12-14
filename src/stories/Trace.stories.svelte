<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import BrainIcon from '@lucide/svelte/icons/brain';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import FilePenIcon from '@lucide/svelte/icons/file-pen';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import SearchIcon from '@lucide/svelte/icons/search';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as CodeBlock from '#lib/components/ui/code-block/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Trace from '#lib/components/ui/trace/index.js';

	const { Story } = defineMeta({
		title: 'UI/Trace',
		component: Trace.Root,
		tags: ['autodocs']
	});

	const reasoning =
		'The build log shows install and compile finish in under a minute. Image optimisation takes almost four, and it runs again on every deploy because its cache key includes the commit hash.\n\nKeying the cache on the lockfile and the image folder instead would let unchanged images be reused.';

	const toolCalls = [
		{ command: 'node --version', output: 'v24.18.0', failed: false },
		{ command: 'npm --version', output: '11.6.2', failed: false },
		{ command: 'pnpm --version', output: 'command not found: pnpm', failed: true }
	];

	const sources = [
		{ title: 'pnpm install | pnpm.io', href: 'https://pnpm.io/cli/install' },
		{ title: 'Continuous integration | pnpm.io', href: 'https://pnpm.io/continuous-integration' },
		{ title: 'Remote functions | svelte.dev', href: 'https://svelte.dev/docs/kit/remote-functions' }
	];
</script>

<Story name="Lines">
	{#snippet template()}
		<!-- A line on its own is plain text: a step with nothing more to show. -->
		<Trace.Root class="max-w-sm">
			<Trace.Line>
				<Trace.Icon><SearchIcon /></Trace.Icon>
				<Trace.Title>Searched for minimumReleaseAge</Trace.Title>
				<Trace.Description>8 results</Trace.Description>
			</Trace.Line>
			<Trace.Line>
				<Trace.Icon><FilePenIcon /></Trace.Icon>
				<Trace.Title>Edited src/routes/(app)/notes/+page.svelte</Trace.Title>
				<Trace.Description class="font-mono">+48 −12</Trace.Description>
			</Trace.Line>
			<Trace.Line>
				<Trace.Icon><TerminalIcon /></Trace.Icon>
				<Trace.Title>Ran pnpm test</Trace.Title>
				<Trace.Description>14s</Trace.Description>
			</Trace.Line>
		</Trace.Root>
	{/snippet}
</Story>

<Story name="Status">
	{#snippet template()}
		<!-- The status shows in colour and motion, so the title says it in words too. -->
		<Trace.Root class="max-w-sm">
			<Trace.Line>
				<Trace.Icon><CircleCheckIcon /></Trace.Icon>
				<Trace.Title>Ran pnpm install</Trace.Title>
			</Trace.Line>
			<Trace.Line status="error">
				<Trace.Icon><CircleAlertIcon /></Trace.Icon>
				<Trace.Title>Failed to run pnpm lint</Trace.Title>
			</Trace.Line>
			<Trace.Line status="running">
				<Trace.Icon><LoaderCircleIcon class="animate-spin" /></Trace.Icon>
				<Trace.Title>Running pnpm build</Trace.Title>
			</Trace.Line>
			<Trace.Line status="pending">
				<Trace.Icon><CircleIcon /></Trace.Icon>
				<Trace.Title>Run pnpm test</Trace.Title>
			</Trace.Line>
		</Trace.Root>
	{/snippet}
</Story>

<Story
	name="Reasoning"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole('button', { name: 'Thought for 4 seconds' });
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(trigger).cursor).toBe('pointer');
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await userEvent.click(trigger);
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await waitFor(() =>
			expect(canvas.getByText(/Image optimisation takes almost four/)).toBeVisible()
		);
		await userEvent.click(trigger);
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	}}
>
	{#snippet template()}
		<Trace.Root class="max-w-sm">
			<Trace.Collapsible>
				<Trace.CollapsibleTrigger>
					<Trace.Line>
						<Trace.Icon><BrainIcon /></Trace.Icon>
						<Trace.Title>Thought for 4 seconds</Trace.Title>
					</Trace.Line>
				</Trace.CollapsibleTrigger>
				<Trace.CollapsibleContent class="whitespace-pre-wrap">{reasoning}</Trace.CollapsibleContent>
			</Trace.Collapsible>
			<Trace.Line status="running">
				<Trace.Icon><BrainIcon /></Trace.Icon>
				<Trace.Title>Thinking</Trace.Title>
			</Trace.Line>
		</Trace.Root>
	{/snippet}
</Story>

<Story
	name="Tool calls"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const failed = canvas.getByRole('button', { name: 'Failed to run pnpm --version' });
		await userEvent.click(failed);
		await waitFor(() => expect(canvas.getByText('command not found: pnpm')).toBeVisible());
	}}
>
	{#snippet template()}
		<!-- A tool's output goes in a small Code block, which keeps its own text colour. -->
		<Trace.Root class="max-w-sm">
			{#each toolCalls as call (call.command)}
				<Trace.Collapsible>
					<Trace.CollapsibleTrigger>
						<Trace.Line status={call.failed ? 'error' : undefined}>
							<Trace.Icon><TerminalIcon /></Trace.Icon>
							<Trace.Title>{call.failed ? 'Failed to run' : 'Ran'} {call.command}</Trace.Title>
						</Trace.Line>
					</Trace.CollapsibleTrigger>
					<Trace.CollapsibleContent>
						<CodeBlock.Root size="sm" variant={call.failed ? 'destructive' : 'default'}>
							<CodeBlock.Content wrap class="max-h-64" code={call.output} />
						</CodeBlock.Root>
					</Trace.CollapsibleContent>
				</Trace.Collapsible>
			{/each}
			<Trace.Line status="running">
				<Trace.Icon><TerminalIcon /></Trace.Icon>
				<Trace.Title>Running bun --version</Trace.Title>
			</Trace.Line>
		</Trace.Root>
	{/snippet}
</Story>

<Story
	name="Sources"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const link = canvas.getByRole('link', { name: /pnpm install \| pnpm\.io/ });
		await expect(link).toHaveAccessibleName('pnpm install | pnpm.io (opens in a new tab)');
		await expect(getComputedStyle(link).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<Trace.Root class="max-w-sm">
			<Trace.Collapsible open>
				<Trace.CollapsibleTrigger>
					<Trace.Line>
						<Trace.Icon><GlobeIcon /></Trace.Icon>
						<Trace.Title>Used {sources.length} sources</Trace.Title>
					</Trace.Line>
				</Trace.CollapsibleTrigger>
				<Trace.CollapsibleContent>
					<Trace.Root>
						{#each sources as source (source.href)}
							<a href={source.href} target="_blank" rel="noopener noreferrer">
								<Trace.Line>
									<Trace.Icon><GlobeIcon /></Trace.Icon>
									<Trace.Title>
										{source.title}
										<span class="sr-only"> (opens in a new tab)</span>
									</Trace.Title>
									<Trace.Icon><ArrowUpRightIcon /></Trace.Icon>
								</Trace.Line>
							</a>
						{/each}
					</Trace.Root>
				</Trace.CollapsibleContent>
			</Trace.Collapsible>
		</Trace.Root>
	{/snippet}
</Story>

<Story
	name="Dialog"
	play={async ({ canvasElement }) => {
		const trigger = within(canvasElement).getByRole('button', {
			name: 'Read 3 files in src/lib/server/notes'
		});
		await expect(getComputedStyle(trigger).cursor).toBe('pointer');
		await userEvent.click(trigger);
		const dialog = await screen.findByRole('dialog');
		await waitFor(() => expect(within(dialog).getByText('domain/note.ts')).toBeVisible());
		await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	}}
>
	{#snippet template()}
		<!-- Wrap the line in another component's trigger, and the line takes its behaviour. -->
		<Trace.Root class="max-w-sm">
			<Dialog.Root>
				<Dialog.Trigger>
					<Trace.Line>
						<Trace.Icon><FileTextIcon /></Trace.Icon>
						<Trace.Title>Read 3 files in src/lib/server/notes</Trace.Title>
						<Trace.Icon><ChevronRightIcon /></Trace.Icon>
					</Trace.Line>
				</Dialog.Trigger>
				<Dialog.Content>
					<Dialog.Header>
						<Dialog.Title>Read 3 files in src/lib/server/notes</Dialog.Title>
						<Dialog.Description>The files read while preparing the answer.</Dialog.Description>
					</Dialog.Header>
					<Trace.Root>
						<Trace.Line>
							<Trace.Icon><FileTextIcon /></Trace.Icon>
							<Trace.Title>domain/note.ts</Trace.Title>
						</Trace.Line>
						<Trace.Line>
							<Trace.Icon><FileTextIcon /></Trace.Icon>
							<Trace.Title>application/commands/add-note.ts</Trace.Title>
						</Trace.Line>
						<Trace.Line>
							<Trace.Icon><FileTextIcon /></Trace.Icon>
							<Trace.Title>index.ts</Trace.Title>
						</Trace.Line>
					</Trace.Root>
				</Dialog.Content>
			</Dialog.Root>
		</Trace.Root>
	{/snippet}
</Story>

<Story
	name="Chain of thought"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// Rows nest: a summary opens into steps, and a step into its detail.
		const step = canvas.getByRole('button', { name: 'Searched for the build log' });
		await userEvent.click(step);
		await waitFor(() => expect(canvas.getByText('github.com')).toBeVisible());
	}}
>
	{#snippet template()}
		<Trace.Root class="max-w-sm">
			<Trace.Collapsible open>
				<Trace.CollapsibleTrigger>
					<Trace.Line status="running">
						<Trace.Title>Looking into the slow deploy</Trace.Title>
					</Trace.Line>
				</Trace.CollapsibleTrigger>
				<Trace.CollapsibleContent>
					<Trace.Root>
						<Trace.Collapsible>
							<Trace.CollapsibleTrigger>
								<Trace.Line>
									<Trace.Icon><SearchIcon /></Trace.Icon>
									<Trace.Title>Searched for the build log</Trace.Title>
								</Trace.Line>
							</Trace.CollapsibleTrigger>
							<Trace.CollapsibleContent class="flex flex-wrap gap-1">
								<Badge variant="secondary">vercel.com</Badge>
								<Badge variant="secondary">github.com</Badge>
							</Trace.CollapsibleContent>
						</Trace.Collapsible>
						<Trace.Line>
							<Trace.Icon><FileTextIcon /></Trace.Icon>
							<Trace.Title>Read the last twelve deploys</Trace.Title>
						</Trace.Line>
						<Trace.Line status="running">
							<Trace.Icon><SearchIcon /></Trace.Icon>
							<Trace.Title>Searching for the cache key</Trace.Title>
						</Trace.Line>
						<Trace.Line status="pending">
							<Trace.Icon><CircleIcon /></Trace.Icon>
							<Trace.Title>Suggest a fix</Trace.Title>
						</Trace.Line>
					</Trace.Root>
				</Trace.CollapsibleContent>
			</Trace.Collapsible>
		</Trace.Root>
	{/snippet}
</Story>
