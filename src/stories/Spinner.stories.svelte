<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const { Story } = defineMeta({
		title: 'UI/Spinner',
		component: Spinner,
		tags: ['autodocs']
	});
</script>

<!-- With no words beside it, it needs an `aria-label`, or a screen reader user does not know
	anything is happening. -->
<Story
	name="On its own"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('status', { name: 'Loading' })).toBeVisible();
	}}
>
	{#snippet template()}
		<Spinner aria-label="Loading" />
	{/snippet}
</Story>

<!-- The button's words say what is happening, so the spinner is hidden from screen readers. -->
<Story name="In a button">
	{#snippet template()}
		<!-- The button's text says what is happening, so the spinner is hidden from screen readers. -->
		<Button disabled>
			<Spinner role="presentation" aria-hidden="true" />
			Sending…
		</Button>
	{/snippet}
</Story>
