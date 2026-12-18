<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import * as Carousel from '#lib/components/ui/carousel/index.js';

	const { Story } = defineMeta({
		title: 'UI/Carousel',
		component: Carousel.Root,
		tags: ['autodocs']
	});

	const slides = ['Plan', 'Write', 'Review', 'Publish', 'Measure'];
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const previous = canvas.getByRole('button', { name: m.ui_carousel_previous() });
		const next = canvas.getByRole('button', { name: m.ui_carousel_next() });

		await waitFor(() => expect(next).toBeEnabled());
		await expect(previous).toBeDisabled();
		await expect(getComputedStyle(next).cursor).toBe('pointer');

		await userEvent.click(next);
		await waitFor(() => expect(previous).toBeEnabled());
		await expect(getComputedStyle(previous).cursor).toBe('pointer');

		await userEvent.click(previous);
		await waitFor(() => expect(previous).toBeDisabled());
	}}
>
	{#snippet template()}
		<div class="px-12">
			<Carousel.Root class="w-64" aria-label="Publishing steps">
				<Carousel.Content>
					{#each slides as slide, i (slide)}
						<Carousel.Item aria-label="{i + 1} of {slides.length}">
							<div
								class="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-muted text-muted-foreground"
							>
								<span class="text-display text-foreground">{i + 1}</span>
								<span class="text-body">{slide}</span>
							</div>
						</Carousel.Item>
					{/each}
				</Carousel.Content>
				<Carousel.Previous />
				<Carousel.Next />
			</Carousel.Root>
		</div>
	{/snippet}
</Story>

<Story name="Several per view">
	{#snippet template()}
		<div class="px-12">
			<Carousel.Root opts={{ align: 'start' }} class="w-96" aria-label="Publishing steps">
				<Carousel.Content class="-ms-2">
					{#each slides as slide, i (slide)}
						<Carousel.Item class="basis-1/3 ps-2" aria-label="{i + 1} of {slides.length}">
							<div
								class="flex aspect-square items-center justify-center rounded-lg bg-muted text-body text-muted-foreground"
							>
								{slide}
							</div>
						</Carousel.Item>
					{/each}
				</Carousel.Content>
				<Carousel.Previous />
				<Carousel.Next />
			</Carousel.Root>
		</div>
	{/snippet}
</Story>

<Story name="Looping">
	{#snippet template()}
		<div class="px-12">
			<Carousel.Root opts={{ loop: true }} class="w-64" aria-label="Publishing steps">
				<Carousel.Content>
					{#each slides as slide, i (slide)}
						<Carousel.Item aria-label="{i + 1} of {slides.length}">
							<div
								class="flex aspect-video items-center justify-center rounded-lg bg-muted text-body text-muted-foreground"
							>
								{slide}
							</div>
						</Carousel.Item>
					{/each}
				</Carousel.Content>
				<Carousel.Previous />
				<Carousel.Next />
			</Carousel.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Vertical"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const previous = canvas.getByRole('button', { name: m.ui_carousel_previous() });
		const next = canvas.getByRole('button', { name: m.ui_carousel_next() });
		await waitFor(() => expect(next).toBeEnabled());
		await userEvent.click(next);
		await waitFor(() => expect(previous).toBeEnabled());
	}}
>
	{#snippet template()}
		<div class="py-12">
			<Carousel.Root
				orientation="vertical"
				opts={{ align: 'start' }}
				class="w-64"
				aria-label="Publishing steps"
			>
				<Carousel.Content class="-mt-2 h-48">
					{#each slides as slide, i (slide)}
						<Carousel.Item class="basis-1/2 pt-2" aria-label="{i + 1} of {slides.length}">
							<div
								class="flex h-full items-center justify-center rounded-lg bg-muted text-body text-muted-foreground"
							>
								{slide}
							</div>
						</Carousel.Item>
					{/each}
				</Carousel.Content>
				<Carousel.Previous />
				<Carousel.Next />
			</Carousel.Root>
		</div>
	{/snippet}
</Story>
