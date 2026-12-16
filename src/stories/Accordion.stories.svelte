<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import * as Accordion from '#lib/components/ui/accordion/index.js';

	const { Story } = defineMeta({
		title: 'UI/Accordion',
		component: Accordion.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Single"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole('button', { name: 'Who can see my notes?' });
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		// Triggers show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(trigger).cursor).toBe('pointer');
		await userEvent.click(trigger);
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await waitFor(() =>
			expect(canvas.getByText('Everyone in the workspace you wrote them in.')).toBeVisible()
		);
		// Only one section is open at a time.
		await expect(canvas.getByRole('button', { name: 'Can I undo a delete?' })).toHaveAttribute(
			'aria-expanded',
			'false'
		);
	}}
>
	{#snippet template()}
		<Accordion.Root type="single" class="max-w-md">
			<Accordion.Item value="visibility">
				<Accordion.Trigger>Who can see my notes?</Accordion.Trigger>
				<Accordion.Content>Everyone in the workspace you wrote them in.</Accordion.Content>
			</Accordion.Item>
			<Accordion.Item value="undo">
				<Accordion.Trigger>Can I undo a delete?</Accordion.Trigger>
				<Accordion.Content>No. A deleted note is gone for good.</Accordion.Content>
			</Accordion.Item>
			<Accordion.Item value="export">
				<Accordion.Trigger>Can I export my notes?</Accordion.Trigger>
				<Accordion.Content>Not yet. It is on the list.</Accordion.Content>
			</Accordion.Item>
		</Accordion.Root>
	{/snippet}
</Story>

<!-- Lets people keep several sections open, to compare them. With one at a time, opening a
	section closes the last, which keeps a long page short. -->
<Story
	name="Multiple"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const first = canvas.getByRole('button', { name: 'Notifications' });
		const second = canvas.getByRole('button', { name: 'Privacy' });
		await userEvent.click(second);
		// Opening one leaves the others as they were.
		await expect(first).toHaveAttribute('aria-expanded', 'true');
		await expect(second).toHaveAttribute('aria-expanded', 'true');
	}}
>
	{#snippet template()}
		<Accordion.Root type="multiple" value={['notifications']} class="max-w-md">
			<Accordion.Item value="notifications">
				<Accordion.Trigger>Notifications</Accordion.Trigger>
				<Accordion.Content>We email you when someone invites you to a workspace.</Accordion.Content>
			</Accordion.Item>
			<Accordion.Item value="privacy">
				<Accordion.Trigger>Privacy</Accordion.Trigger>
				<Accordion.Content>
					Your email address is shown only to people in your workspaces.
				</Accordion.Content>
			</Accordion.Item>
		</Accordion.Root>
	{/snippet}
</Story>

<Story
	name="Disabled item"
	play={async ({ canvasElement }) => {
		const trigger = within(canvasElement).getByRole('button', { name: 'Billing' });
		await expect(trigger).toBeDisabled();
	}}
>
	{#snippet template()}
		<Accordion.Root type="single" class="max-w-md">
			<Accordion.Item value="profile">
				<Accordion.Trigger>Profile</Accordion.Trigger>
				<Accordion.Content>Your name and email address.</Accordion.Content>
			</Accordion.Item>
			<Accordion.Item value="billing" disabled>
				<Accordion.Trigger>Billing</Accordion.Trigger>
				<Accordion.Content>Plans and invoices.</Accordion.Content>
			</Accordion.Item>
		</Accordion.Root>
	{/snippet}
</Story>
