<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { page } from '$app/state';
	import PageLinks from '#lib/components/page/page-links.svelte';

	const { Story } = defineMeta({
		title: 'Page/Page links',
		component: PageLinks,
		tags: ['autodocs'],
		args: { label: 'Pages of notes', newer: 'newest-here', older: 'oldest-here' },
		beforeEach: () => {
			Object.assign(page, { url: new URL('https://example.com/notes?q=moth&before=somewhere') });
		}
	});
</script>

<Story
	name="Between two pages"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('navigation', { name: 'Pages of notes' })).toBeVisible();
		// The search stays, and the place in the list changes.
		await expect(canvas.getByRole('link', { name: m.list_newer() })).toHaveAttribute(
			'href',
			'?q=moth&after=newest-here'
		);
		await expect(canvas.getByRole('link', { name: m.list_older() })).toHaveAttribute(
			'href',
			'?q=moth&before=oldest-here'
		);
	}}
/>

<Story name="On the newest page" args={{ newer: null }} />

<Story name="On the oldest page" args={{ older: null }} />

<Story
	name="Everything on one page"
	args={{ newer: null, older: null }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole('navigation')).toBeNull();
	}}
/>
