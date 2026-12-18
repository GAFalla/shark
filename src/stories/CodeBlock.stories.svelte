<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import WrapTextIcon from '@lucide/svelte/icons/text-wrap';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as CodeBlock from '#lib/components/ui/code-block/index.js';
	import { loadHighlighter } from '#lib/highlighter.js';
	import { useHighlightedCode } from '#lib/hooks/use-highlighted-code.svelte.js';

	const { Story } = defineMeta({
		title: 'UI/Code block',
		component: CodeBlock.Root,
		tags: ['autodocs'],
		// Highlighting loads its themes and languages on demand, which can take longer than a play
		// function waits while every story is starting at once. So they load before a story renders.
		loaders: [
			async () => {
				await Promise.all(['ansi', 'js', 'json', 'svelte', 'ts'].map(loadHighlighter));
			}
		]
	});

	const command = 'pnpm add valibot';
	const installOutput = `$ ${command}
Packages: +1
Progress: resolved 412, reused 411, downloaded 1, added 1, done
Done in 2.8s using pnpm v10.18.0`;

	const packageJson = `{
  "name": "notes",
  "private": true,
  "scripts": {
    "dev": "vite dev",
    "build": "vite build"
  }
}`;

	const typescript = `import { noteText } from './domain/note.js';

// Adds a note to the actor's workspace.
export function makeAddNote({ noteRepository, newId }: Ports) {
  return async (actor: Actor, { text }: { text: string }) => {
    const id = newId();
    await noteRepository.add(actor.workspace.id, { id, text: noteText(text) });
    return id;
  };
}`;

	// Written in two pieces, so it does not end this story's own script.
	const scriptEnd = '</' + 'script>';
	const svelte = `<script lang="ts">
  let count = $state(0);
${scriptEnd}

<Button onclick={() => count++}>Clicked {count} times</Button>`;

	const middleOfFile = `  if (!actor) {
    error(401);
  }
  const notes = await listMyNotes(actor);
  return notes.map(toRow);
}`;

	const config = `export default {
  kit: {
    experimental: {
      remoteFunctions: true
    }
  },
  compilerOptions: {
    experimental: { async: true }
  }
};`;
	const highlightedLines = [2, 3, 4];

	const patch = ` export function greeting(name: string) {
-  return 'Hello, ' + name;
+  return \`Hello, \${name}!\`;
 }`;

	function diffVariant(line: string) {
		if (line.startsWith('+')) return 'added';
		if (line.startsWith('-')) return 'removed';
		return 'default';
	}
	const patchLines = patch.split('\n');
	const patchCode = patchLines.map((line) => line.slice(1)).join('\n');

	const longLine =
		'Error: The request is too large. The prompt is 212,431 tokens and the limit is 200,000 tokens. Remove some messages, or summarise the conversation, and try again.';

	const lintOutput = `$ pnpm lint
src/routes/(app)/notes/+page.svelte
  18:22  error    'notes' is possibly 'undefined'. Add a guard before calling map  @typescript-eslint/no-unsafe-call
  42:7   warning  Unused variable 'draft'  @typescript-eslint/no-unused-vars
2 problems (1 error, 1 warning)`;

	const stackTrace = `TypeError: Cannot read properties of undefined (reading 'map')
    at NoteList (src/routes/(app)/notes/note-list.svelte:18:22)
    at render (node_modules/svelte/src/internal/client/render.js:301:12)`;

	const logs = Array.from(
		{ length: 40 },
		(_, index) =>
			`[${String(index + 1).padStart(2, '0')}] GET /notes 200 in ${12 + ((index * 7) % 40)}ms`
	).join('\n');

	const escape = '\u001b';
	const testOutput = `$ pnpm test
${escape}[32m✓${escape}[39m src/format.spec.ts ${escape}[2m(4 tests)${escape}[22m
${escape}[32m✓${escape}[39m src/parse.spec.ts ${escape}[2m(7 tests)${escape}[22m
${escape}[31m✗${escape}[39m src/stream.spec.ts ${escape}[2m(3 tests | 1 failed)${escape}[22m
${escape}[31mAssertionError: expected 'hello' to be 'hello world'${escape}[39m
Tests  ${escape}[31m1 failed${escape}[39m | ${escape}[32m13 passed${escape}[39m (14)`;
	// What the copy button copies: the output without its colour codes.
	const testOutputPlain = testOutput.replaceAll(new RegExp(`${escape}\\[[\\d;]*m`, 'g'), '');

	// Highlighting loads after the first render. Wait for every block to have its colours, so
	// the accessibility check that runs after `play` sees them.
	async function highlighted(canvasElement: HTMLElement) {
		const blocks = canvasElement.querySelectorAll('[data-slot="code-block"]');
		await waitFor(async () => {
			for (const block of blocks) {
				await expect(block.querySelector('[style*="--shiki-light"]')).not.toBeNull();
			}
		});
	}

	let wrap = $state(true);
	let expanded = $state(false);
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// The test browser may refuse the clipboard, so stand in for it.
		const writeText = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
		const copy = canvas.getByRole('button', { name: m.ui_code_copy() });
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(copy).cursor).toBe('pointer');
		await userEvent.click(copy);
		await expect(writeText).toHaveBeenCalledWith(command);
		// The button says it worked, and a live region tells a screen reader.
		await waitFor(() =>
			expect(canvas.getByRole('button', { name: m.ui_code_copied() })).toBeVisible()
		);
		writeText.mockRestore();
	}}
>
	{#snippet template()}
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>
					<TerminalIcon />
					Terminal
				</CodeBlock.Title>
				<CodeBlock.Actions>
					<CodeBlock.CopyButton value={command} />
				</CodeBlock.Actions>
			</CodeBlock.Header>
			<CodeBlock.Content code={installOutput} />
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story name="Plain">
	{#snippet template()}
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Content code={installOutput} />
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story
	name="Floating actions"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const copy = canvas.getByRole('button', { name: m.ui_code_copy() });
		// The actions are hidden until the block is hovered or has focus, so keyboard users can
		// reach them; the content takes focus too, so they can scroll it.
		await userEvent.tab();
		await expect(copy).toHaveFocus();
		await waitFor(() => expect(getComputedStyle(copy.parentElement!).opacity).toBe('1'));
		await userEvent.tab();
		await expect(canvasElement.querySelector('[data-slot="code-block-content"]')).toHaveFocus();
	}}
>
	{#snippet template()}
		<!-- With no header, the actions float at the top end. -->
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Actions>
				<CodeBlock.CopyButton value={installOutput} />
			</CodeBlock.Actions>
			<CodeBlock.Content code={installOutput} />
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story
	name="Syntax highlighting"
	play={async ({ canvasElement }) => {
		await highlighted(canvasElement);
		// Comments use a darker grey than the theme's, to stay readable on highlighted lines
		// (src/lib/highlighter.ts).
		await expect(canvasElement.querySelector('[style*="--shiki-light: #59636e"]')).not.toBeNull();
	}}
>
	{#snippet template()}
		<!-- useHighlightedCode loads Shiki and the language on first use, from the app itself. -->
		{const json = useHighlightedCode(
			() => packageJson,
			() => 'json'
		)}
		{const ts = useHighlightedCode(
			() => typescript,
			() => 'ts'
		)}
		{const component = useHighlightedCode(
			() => svelte,
			() => 'svelte'
		)}
		<div class="flex max-w-xl flex-col gap-4">
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title>package.json</CodeBlock.Title>
				</CodeBlock.Header>
				<CodeBlock.Content>
					{#each json.current as line, index (index)}
						<CodeBlock.Line code={line} />
					{/each}
				</CodeBlock.Content>
			</CodeBlock.Root>
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title>src/lib/server/notes/application/commands/add-note.ts</CodeBlock.Title>
					<CodeBlock.Actions>
						<CodeBlock.CopyButton value={typescript} />
					</CodeBlock.Actions>
				</CodeBlock.Header>
				<CodeBlock.Content lineNumbers>
					{#each ts.current as line, index (index)}
						<CodeBlock.Line code={line} />
					{/each}
				</CodeBlock.Content>
			</CodeBlock.Root>
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title>counter.svelte</CodeBlock.Title>
				</CodeBlock.Header>
				<CodeBlock.Content>
					{#each component.current as line, index (index)}
						<CodeBlock.Line code={line} />
					{/each}
				</CodeBlock.Content>
			</CodeBlock.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Terminal colours"
	play={async ({ canvasElement }) => {
		await highlighted(canvasElement);
		// Dim text is shown in the colour for secondary text, which is readable in both themes.
		await expect(within(canvasElement).getByText('(4 tests)')).toHaveClass('text-muted-foreground');
	}}
>
	{#snippet template()}
		<!-- The "ansi" language turns terminal colour codes into colours. -->
		{const lines = useHighlightedCode(
			() => testOutput,
			() => 'ansi'
		)}
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>
					<TerminalIcon />
					Terminal
				</CodeBlock.Title>
				<CodeBlock.Actions>
					<CodeBlock.CopyButton value={testOutputPlain} />
				</CodeBlock.Actions>
			</CodeBlock.Header>
			<CodeBlock.Content wrap>
				{#each lines.current as line, index (index)}
					<CodeBlock.Line code={line} />
				{/each}
			</CodeBlock.Content>
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story name="Line numbers">
	{#snippet template()}
		<div class="flex max-w-md flex-col gap-4">
			<CodeBlock.Root>
				<CodeBlock.Content lineNumbers code={packageJson} />
			</CodeBlock.Root>
			<!-- A snippet from the middle of a file numbers from where it starts. -->
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title>src/routes/(app)/notes/notes.remote.ts</CodeBlock.Title>
				</CodeBlock.Header>
				<CodeBlock.Content lineNumbers startLine={995} code={middleOfFile} />
			</CodeBlock.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Highlighted lines"
	play={async ({ canvasElement }) => {
		await highlighted(canvasElement);
	}}
>
	{#snippet template()}
		{const lines = useHighlightedCode(
			() => config,
			() => 'js'
		)}
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>svelte.config.js</CodeBlock.Title>
			</CodeBlock.Header>
			<CodeBlock.Content lineNumbers>
				{#each lines.current as line, index (index)}
					<CodeBlock.Line
						code={line}
						variant={highlightedLines.includes(index) ? 'highlighted' : 'default'}
					/>
				{/each}
			</CodeBlock.Content>
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story
	name="Diff"
	play={async ({ canvasElement }) => {
		await highlighted(canvasElement);
	}}
>
	{#snippet template()}
		<!-- Each changed line has a + or − marker as well as its colour. -->
		{const lines = useHighlightedCode(
			() => patchCode,
			() => 'ts'
		)}
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>src/lib/greeting.ts</CodeBlock.Title>
				<CodeBlock.Actions>
					<CodeBlock.CopyButton value={patch} />
				</CodeBlock.Actions>
			</CodeBlock.Header>
			<CodeBlock.Content>
				{#each lines.current as line, index (index)}
					<CodeBlock.Line code={line} variant={diffVariant(patchLines[index])} />
				{/each}
			</CodeBlock.Content>
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story
	name="Wrap"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const toggle = canvas.getByRole('button', { name: 'Wrap lines' });
		const content = canvasElement.querySelectorAll('[data-slot="code-block-content"]')[1];
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await expect(content).toHaveAttribute('data-wrap');
		await userEvent.click(toggle);
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await expect(content).not.toHaveAttribute('data-wrap');
		await userEvent.click(toggle);
	}}
>
	{#snippet template()}
		<div class="flex max-w-md flex-col gap-4">
			<!-- Long lines scroll unless the content wraps. -->
			<CodeBlock.Root>
				<CodeBlock.Content code={longLine} />
			</CodeBlock.Root>
			<!-- A toggle keeps its own state and passes it to `wrap`. -->
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title>
						<TerminalIcon />
						Terminal
					</CodeBlock.Title>
					<CodeBlock.Actions>
						<Button
							variant="ghost"
							size="icon-xs"
							aria-label="Wrap lines"
							aria-pressed={wrap}
							class="aria-pressed:text-foreground"
							onclick={() => (wrap = !wrap)}
						>
							<WrapTextIcon />
						</Button>
						<CodeBlock.CopyButton value={lintOutput} />
					</CodeBlock.Actions>
				</CodeBlock.Header>
				<CodeBlock.Content {wrap} code={lintOutput} />
			</CodeBlock.Root>
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex max-w-md flex-col gap-4">
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title>
						<TerminalIcon />
						Default
					</CodeBlock.Title>
				</CodeBlock.Header>
				<CodeBlock.Content wrap code={installOutput} />
			</CodeBlock.Root>
			<!-- The small size suits tool output, as in a Trace. -->
			<CodeBlock.Root size="sm">
				<CodeBlock.Header>
					<CodeBlock.Title>
						<TerminalIcon />
						Small
					</CodeBlock.Title>
				</CodeBlock.Header>
				<CodeBlock.Content wrap code={installOutput} />
			</CodeBlock.Root>
		</div>
	{/snippet}
</Story>

<Story name="Destructive">
	{#snippet template()}
		<CodeBlock.Root variant="destructive" class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>Error</CodeBlock.Title>
				<CodeBlock.Actions>
					<CodeBlock.CopyButton value={stackTrace} />
				</CodeBlock.Actions>
			</CodeBlock.Header>
			<CodeBlock.Content wrap code={stackTrace} />
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story name="Height">
	{#snippet template()}
		<!-- A capped block scrolls inside itself, and fades at the edges as it does. -->
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>Logs</CodeBlock.Title>
				<CodeBlock.Actions>
					<CodeBlock.CopyButton value={logs} />
				</CodeBlock.Actions>
			</CodeBlock.Header>
			<CodeBlock.Content class="max-h-48 scroll-fade-y" code={logs} />
		</CodeBlock.Root>
	{/snippet}
</Story>

<Story
	name="Show more"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const more = canvas.getByRole('button', { name: 'Show more' });
		await expect(getComputedStyle(more).cursor).toBe('pointer');
		await expect(more).toHaveAttribute('aria-expanded', 'false');
		await userEvent.click(more);
		const less = canvas.getByRole('button', { name: 'Show less' });
		await expect(less).toHaveAttribute('aria-expanded', 'true');
		await userEvent.click(less);
	}}
>
	{#snippet template()}
		{const id = 'code-block-show-more'}
		<CodeBlock.Root class="max-w-md">
			<CodeBlock.Header>
				<CodeBlock.Title>Logs</CodeBlock.Title>
			</CodeBlock.Header>
			<CodeBlock.Content
				{id}
				lineNumbers
				code={logs}
				class={expanded ? 'max-h-96 scroll-fade-y' : 'max-h-48 scroll-fade-y overflow-y-hidden'}
			/>
			<CodeBlock.Footer class="justify-center">
				<Button
					variant="ghost"
					size="xs"
					aria-expanded={expanded}
					aria-controls={id}
					onclick={() => (expanded = !expanded)}
				>
					<ChevronDownIcon class="transition-transform in-aria-expanded:rotate-180" />
					{expanded ? 'Show less' : 'Show more'}
				</Button>
			</CodeBlock.Footer>
		</CodeBlock.Root>
	{/snippet}
</Story>
