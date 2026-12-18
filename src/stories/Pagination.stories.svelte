<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Pagination from '#lib/components/ui/pagination/index.js';

	const { Story } = defineMeta({
		title: 'UI/Pagination',
		component: Pagination.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('button', { name: /5/ })).toHaveAttribute('aria-current', 'page');

		const next = canvas.getByRole('button', { name: m.ui_pagination_next_label() });
		await expect(getComputedStyle(next).cursor).toBe('pointer');
		await userEvent.click(next);
		await expect(canvas.getByRole('button', { name: /6/ })).toHaveAttribute('aria-current', 'page');

		const page = canvas.getByRole('button', { name: /10/ });
		await expect(getComputedStyle(page).cursor).toBe('pointer');
		await userEvent.click(page);
		await expect(page).toHaveAttribute('aria-current', 'page');
		await expect(next).toBeDisabled();
	}}
>
	{#snippet template()}
		<Pagination.Root count={100} perPage={10} page={5}>
			{#snippet children({ pages, currentPage })}
				<Pagination.Content>
					<Pagination.Item>
						<Pagination.Previous />
					</Pagination.Item>
					{#each pages as page (page.key)}
						{#if page.type === 'ellipsis'}
							<Pagination.Item>
								<Pagination.Ellipsis />
							</Pagination.Item>
						{:else}
							<Pagination.Item>
								<Pagination.Link {page} isActive={currentPage === page.value}>
									{page.value}
								</Pagination.Link>
							</Pagination.Item>
						{/if}
					{/each}
					<Pagination.Item>
						<Pagination.Next />
					</Pagination.Item>
				</Pagination.Content>
			{/snippet}
		</Pagination.Root>
	{/snippet}
</Story>

<Story name="Page numbers only">
	{#snippet template()}
		<Pagination.Root count={50} perPage={10} page={2}>
			{#snippet children({ pages, currentPage })}
				<Pagination.Content>
					{#each pages as page (page.key)}
						{#if page.type === 'page'}
							<Pagination.Item>
								<Pagination.Link {page} isActive={currentPage === page.value}>
									{page.value}
								</Pagination.Link>
							</Pagination.Item>
						{/if}
					{/each}
				</Pagination.Content>
			{/snippet}
		</Pagination.Root>
	{/snippet}
</Story>

<Story
	name="Previous and next only"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const previous = canvas.getByRole('button', { name: m.ui_pagination_previous_label() });
		await expect(previous).toBeDisabled();
		await userEvent.click(canvas.getByRole('button', { name: m.ui_pagination_next_label() }));
		await expect(previous).toBeEnabled();
	}}
>
	{#snippet template()}
		<Pagination.Root count={100} perPage={25} class="mx-0 w-auto">
			<Pagination.Content>
				<Pagination.Item>
					<Pagination.Previous />
				</Pagination.Item>
				<Pagination.Item>
					<Pagination.Next />
				</Pagination.Item>
			</Pagination.Content>
		</Pagination.Root>
	{/snippet}
</Story>
