<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, waitFor, within } from 'storybook/test';
	import InfoIcon from '@lucide/svelte/icons/info';
	import PublicPage from '#lib/components/page/public-page.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	const { Story } = defineMeta({
		title: 'Page/Public page',
		component: PublicPage,
		tags: ['autodocs'],
		// Each fills the screen, so each has a frame of its own on the docs page.
		parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '420px' } } }
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('heading', { level: 1, name: 'Check your email' })).toBeVisible();
		await waitFor(() => expect(document.title).toBe(m.page_title({ page: 'Check your email' })));
	}}
>
	{#snippet template()}
		<PublicPage
			title="Check your email"
			description="We have sent you a link to confirm your email address."
		>
			<Card.Content>
				<p class="text-body text-muted-foreground">Nothing after a few minutes? Check your spam.</p>
			</Card.Content>
			<Card.Footer>
				<Button variant="outline">Go to sign in</Button>
			</Card.Footer>
		</PublicPage>
	{/snippet}
</Story>

<!-- Something true of the page, such as why they were sent here, goes above the card, in an
	Alert. -->
<Story name="With a notice">
	{#snippet template()}
		<PublicPage title="Sign in">
			{#snippet notice()}
				<Alert.Root role="status">
					<InfoIcon />
					<Alert.Description>
						Your password has changed. Sign in with the new one.
					</Alert.Description>
				</Alert.Root>
			{/snippet}
			<Card.Footer>
				<Button class="w-full">Sign in</Button>
			</Card.Footer>
		</PublicPage>
	{/snippet}
</Story>
