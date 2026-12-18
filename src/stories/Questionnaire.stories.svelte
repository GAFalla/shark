<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
	import * as Questionnaire from '#lib/components/ui/questionnaire/index.js';

	const { Story } = defineMeta({
		title: 'UI/Questionnaire',
		component: Questionnaire.Root,
		tags: ['autodocs']
	});

	const briefItems = [
		{
			name: 'kind',
			required: true,
			choices: [{ value: 'feature' }, { value: 'fix' }, { value: 'refactor' }]
		},
		{
			name: 'constraints',
			choices: [{ value: 'no-dependencies' }, { value: 'no-migrations' }]
		},
		{
			name: 'review',
			required: true,
			choices: [{ value: 'tests' }, { value: 'diff' }, { value: 'pairing' }]
		}
	] as const;

	const onBrief = fn();

	function submitBrief(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		// The form has no action: stay on the page and read the answers.
		event.preventDefault();
		const answers = new FormData(event.currentTarget);
		onBrief({ kind: answers.get('kind'), review: answers.getAll('review') });
	}

	const actionItems = [
		{
			name: 'action',
			required: true,
			choices: [{ value: 'inspect' }, { value: 'tests' }, { value: 'patch' }]
		}
	] as const;

	const approachItems = [
		{
			name: 'approach',
			required: true,
			choices: [{ value: 'smallest' }, { value: 'module' }]
		}
	] as const;

	const dateItems = [{ name: 'deadline', required: true }] as const;

	function preventSubmit(event: SubmitEvent) {
		event.preventDefault();
	}
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const progress = canvas.getByRole('progressbar', { name: m.ui_questionnaire_progress_label() });
		await expect(progress).toHaveTextContent(m.ui_questionnaire_progress({ current: 1, total: 3 }));

		// A required question cannot be passed unanswered.
		const next = canvas.getByRole('button', { name: m.ui_questionnaire_next() });
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(next).cursor).toBe('pointer');
		await userEvent.click(next);
		await waitFor(() =>
			expect(canvas.getByRole('alert')).toHaveTextContent(m.ui_questionnaire_error_required())
		);

		const fix = canvas.getByRole('radio', { name: 'Bug fix' });
		await expect(getComputedStyle(fix).cursor).toBe('pointer');
		await userEvent.click(fix);
		await expect(fix).toBeChecked();
		await userEvent.click(next);
		await expect(progress).toHaveTextContent(m.ui_questionnaire_progress({ current: 2, total: 3 }));

		// Going back keeps the answer.
		await userEvent.click(canvas.getByRole('button', { name: m.ui_questionnaire_previous() }));
		await expect(progress).toHaveTextContent(m.ui_questionnaire_progress({ current: 1, total: 3 }));
		await expect(canvas.getByRole('radio', { name: 'Bug fix' })).toBeChecked();
		await userEvent.click(canvas.getByRole('button', { name: m.ui_questionnaire_next() }));

		// An optional question can be skipped.
		await userEvent.click(canvas.getByRole('button', { name: m.ui_questionnaire_skip() }));
		await expect(progress).toHaveTextContent(m.ui_questionnaire_progress({ current: 3, total: 3 }));

		await userEvent.click(canvas.getByRole('checkbox', { name: 'Run the tests' }));
		await userEvent.click(canvas.getByRole('checkbox', { name: 'Review the final diff' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Send the brief' }));
		await expect(onBrief).toHaveBeenCalledWith({ kind: 'fix', review: ['tests', 'diff'] });
	}}
>
	{#snippet template()}
		<Questionnaire.Root class="max-w-md" items={briefItems} onSubmit={submitBrief}>
			<Questionnaire.Progress />
			<Questionnaire.Item name="kind" required>
				<Questionnaire.Title>What kind of change is this?</Questionnaire.Title>
				<Questionnaire.Description>
					Choose the one that fits the work best.
				</Questionnaire.Description>
				<Questionnaire.Choices>
					<Questionnaire.Choice value="feature">New feature</Questionnaire.Choice>
					<Questionnaire.Choice value="fix">Bug fix</Questionnaire.Choice>
					<Questionnaire.Choice value="refactor">Refactor</Questionnaire.Choice>
				</Questionnaire.Choices>
				<Questionnaire.Error />
			</Questionnaire.Item>
			<Questionnaire.Item name="constraints">
				<Questionnaire.Title>Is there anything it must not change?</Questionnaire.Title>
				<Questionnaire.Description>
					Answer if there is, or skip this question.
				</Questionnaire.Description>
				<Questionnaire.Choices>
					<Questionnaire.Choice value="no-dependencies">
						Add no dependencies
						<Questionnaire.ChoiceDescription>
							Use only the packages already in package.json.
						</Questionnaire.ChoiceDescription>
					</Questionnaire.Choice>
					<Questionnaire.Choice value="no-migrations">
						Leave the database alone
						<Questionnaire.ChoiceDescription>
							Write no migrations, and change no tables.
						</Questionnaire.ChoiceDescription>
					</Questionnaire.Choice>
					<Questionnaire.Input
						aria-label="Something else it must not change"
						placeholder="Something else"
					/>
				</Questionnaire.Choices>
			</Questionnaire.Item>
			<Questionnaire.Item name="review" required multiple>
				<Questionnaire.Title>How should the work be checked?</Questionnaire.Title>
				<Questionnaire.Description>Choose every check that applies.</Questionnaire.Description>
				<Questionnaire.Choices>
					<Questionnaire.Choice value="tests">Run the tests</Questionnaire.Choice>
					<Questionnaire.Choice value="diff">Review the final diff</Questionnaire.Choice>
					<Questionnaire.Choice value="pairing" disabled>
						Pair on it
						<Questionnaire.ChoiceDescription>
							Nobody is free this week.
						</Questionnaire.ChoiceDescription>
					</Questionnaire.Choice>
				</Questionnaire.Choices>
				<Questionnaire.Error />
			</Questionnaire.Item>
			<Questionnaire.Actions>
				<Questionnaire.Previous />
				<Questionnaire.Skip />
				<Questionnaire.Next />
				<Questionnaire.Submit>Send the brief</Questionnaire.Submit>
			</Questionnaire.Actions>
		</Questionnaire.Root>
	{/snippet}
</Story>

<Story
	name="Shortcuts"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// Each answer shows its key, and pressing it chooses the answer.
		await expect(canvas.getByRole('radio', { name: /Run the relevant tests/ })).not.toBeChecked();
		await userEvent.click(canvas.getByRole('radio', { name: /Inspect the code/ }));
		await userEvent.keyboard('b');
		await expect(canvas.getByRole('radio', { name: /Run the relevant tests/ })).toBeChecked();
	}}
>
	{#snippet template()}
		<Questionnaire.Root
			class="max-w-md"
			items={actionItems}
			shortcuts="letters"
			onSubmit={preventSubmit}
		>
			<Questionnaire.Item name="action" required>
				<Questionnaire.Title>What should happen next?</Questionnaire.Title>
				<Questionnaire.Description>
					Press the letter beside an answer to choose it.
				</Questionnaire.Description>
				<Questionnaire.Choices>
					<Questionnaire.Choice value="inspect">Inspect the code</Questionnaire.Choice>
					<Questionnaire.Choice value="tests">Run the relevant tests</Questionnaire.Choice>
					<Questionnaire.Choice value="patch">Prepare the patch</Questionnaire.Choice>
				</Questionnaire.Choices>
				<Questionnaire.Error />
			</Questionnaire.Item>
			<Questionnaire.Actions>
				<Questionnaire.Submit>Confirm</Questionnaire.Submit>
			</Questionnaire.Actions>
		</Questionnaire.Root>
	{/snippet}
</Story>

<Story
	name="Freeform answer"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const other = canvas.getByRole('textbox', { name: 'Another approach' });
		await userEvent.type(other, 'Rename it first, then move it');
		await expect(other).toHaveValue('Rename it first, then move it');
	}}
>
	{#snippet template()}
		<!-- A text answer beside the fixed ones. It needs a name of its own: a placeholder is not one. -->
		<Questionnaire.Root class="max-w-md" items={approachItems} onSubmit={preventSubmit}>
			<Questionnaire.Item name="approach" required>
				<Questionnaire.Title>How should the refactor be done?</Questionnaire.Title>
				<Questionnaire.Choices>
					<Questionnaire.Choice value="smallest">
						Make the smallest safe change
					</Questionnaire.Choice>
					<Questionnaire.Choice value="module">One module at a time</Questionnaire.Choice>
					<Questionnaire.Input
						aria-label="Another approach"
						placeholder="Describe another approach"
					/>
				</Questionnaire.Choices>
				<Questionnaire.Error />
			</Questionnaire.Item>
			<Questionnaire.Actions>
				<Questionnaire.Submit>Use this approach</Questionnaire.Submit>
			</Questionnaire.Actions>
		</Questionnaire.Root>
	{/snippet}
</Story>

<Story
	name="Invalid"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('alert')).toHaveTextContent(
			'Choose a date at least a day ahead.'
		);
	}}
>
	{#snippet template()}
		<!-- A check made elsewhere, such as by a schema, marks the item invalid and shows its message. -->
		<Questionnaire.Root class="max-w-md" items={dateItems} onSubmit={preventSubmit}>
			<Questionnaire.Item name="deadline" required invalid>
				<Questionnaire.Title>When is it due?</Questionnaire.Title>
				<Questionnaire.Choices>
					<Questionnaire.Input type="date" aria-label="Due date" defaultValue="2026-12-14" />
				</Questionnaire.Choices>
				<Questionnaire.Error>Choose a date at least a day ahead.</Questionnaire.Error>
			</Questionnaire.Item>
			<Questionnaire.Actions>
				<Questionnaire.Submit>Save</Questionnaire.Submit>
			</Questionnaire.Actions>
		</Questionnaire.Root>
	{/snippet}
</Story>
