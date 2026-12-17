<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import MailIcon from '@lucide/svelte/icons/mail';
	import SearchIcon from '@lucide/svelte/icons/search';
	import XIcon from '@lucide/svelte/icons/x';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const buttonSizes = ['xs', 'sm', 'icon-xs', 'icon-sm'] as const;

	const { Story } = defineMeta({
		title: 'UI/Input group',
		component: InputGroup.Root,
		tags: ['autodocs']
	});
</script>

<script lang="ts">
	let showPassword = $state(false);
	let comment = $state('');
</script>

<Story
	name="Icon"
	play={async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText('Search notes');
		await userEvent.type(input, 'groceries');
		await expect(input).toHaveValue('groceries');
	}}
>
	{#snippet template()}
		<Field.Field class="w-80">
			<Field.Label for="icon">Search notes</Field.Label>
			<InputGroup.Root>
				<InputGroup.Input id="icon" type="search" placeholder="Search…" />
				<InputGroup.Addon>
					<SearchIcon />
				</InputGroup.Addon>
			</InputGroup.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Inline start and end">
	{#snippet template()}
		<Field.Group class="w-80">
			<Field.Field>
				<Field.Label for="start">Email</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="start" type="email" placeholder="you@example.com" />
					<InputGroup.Addon align="inline-start">
						<MailIcon />
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
			<Field.Field>
				<Field.Label for="end">Search members</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="end" type="search" placeholder="Name or email" />
					<InputGroup.Addon align="inline-end">
						<Spinner />
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
		</Field.Group>
	{/snippet}
</Story>

<Story name="Text">
	{#snippet template()}
		<Field.Group class="w-80">
			<Field.Field>
				<Field.Label for="text-url">Website</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="text-url" placeholder="example" />
					<InputGroup.Addon>
						<InputGroup.Text>https://</InputGroup.Text>
					</InputGroup.Addon>
					<InputGroup.Addon align="inline-end">
						<InputGroup.Text>.com</InputGroup.Text>
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
			<Field.Field>
				<Field.Label for="text-amount">Amount</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="text-amount" inputmode="decimal" placeholder="0.00" />
					<InputGroup.Addon>
						<InputGroup.Text>£</InputGroup.Text>
					</InputGroup.Addon>
					<InputGroup.Addon align="inline-end">
						<InputGroup.Text>GBP</InputGroup.Text>
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
		</Field.Group>
	{/snippet}
</Story>

<Story
	name="Button"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const input = canvas.getByLabelText('Password');
		const reveal = canvas.getByRole('button', { name: 'Show password' });
		await expect(input).toHaveAttribute('type', 'password');
		await userEvent.click(reveal);
		await expect(input).toHaveAttribute('type', 'text');
		await expect(canvas.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(reveal).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<Field.Group class="w-80">
			<Field.Field>
				<Field.Label for="button-password">Password</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input
						id="button-password"
						type={showPassword ? 'text' : 'password'}
						value="correct horse"
					/>
					<InputGroup.Addon align="inline-end">
						<InputGroup.Button
							size="icon-xs"
							aria-label={showPassword ? 'Hide password' : 'Show password'}
							onclick={() => (showPassword = !showPassword)}
						>
							{#if showPassword}
								<EyeOffIcon />
							{:else}
								<EyeIcon />
							{/if}
						</InputGroup.Button>
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
			<Field.Field>
				<Field.Label for="button-search">Search</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="button-search" type="search" placeholder="Search notes" />
					<InputGroup.Addon align="inline-end">
						<InputGroup.Button variant="secondary">Search</InputGroup.Button>
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
		</Field.Group>
	{/snippet}
</Story>

<Story name="Button sizes">
	{#snippet template()}
		<div class="grid w-80 gap-4">
			{#each buttonSizes as size (size)}
				<InputGroup.Root>
					<InputGroup.Input
						aria-label="Invitation link, button size {size}"
						value="https://example.com/i/7Kq2"
						readonly
					/>
					<InputGroup.Addon align="inline-end">
						{#if size.startsWith('icon')}
							<InputGroup.Button {size} aria-label="Copy">
								<CopyIcon />
							</InputGroup.Button>
						{:else}
							<InputGroup.Button {size}>
								<CopyIcon />
								Copy
							</InputGroup.Button>
						{/if}
					</InputGroup.Addon>
				</InputGroup.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Keyboard shortcut">
	{#snippet template()}
		<InputGroup.Root class="w-80">
			<InputGroup.Input type="search" aria-label="Search" placeholder="Search…" />
			<InputGroup.Addon>
				<SearchIcon />
			</InputGroup.Addon>
			<InputGroup.Addon align="inline-end">
				<Kbd>⌘K</Kbd>
			</InputGroup.Addon>
		</InputGroup.Root>
	{/snippet}
</Story>

<Story name="Block start and end">
	{#snippet template()}
		<Field.Group class="w-80">
			<Field.Field>
				<Field.Label for="block-start">Full name</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="block-start" placeholder="Ada Lovelace" />
					<InputGroup.Addon align="block-start">
						<InputGroup.Text>As it appears on your invoices</InputGroup.Text>
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
			<Field.Field>
				<Field.Label for="block-end">Amount</Field.Label>
				<InputGroup.Root>
					<InputGroup.Input id="block-end" inputmode="decimal" placeholder="0.00" />
					<InputGroup.Addon align="block-end">
						<InputGroup.Text>Paid in pounds sterling</InputGroup.Text>
					</InputGroup.Addon>
				</InputGroup.Root>
			</Field.Field>
		</Field.Group>
	{/snippet}
</Story>

<Story
	name="Textarea"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByLabelText('Comment'), 'Looks good');
		await expect(canvas.getByText('10/280')).toBeInTheDocument();
	}}
>
	{#snippet template()}
		<Field.Field class="w-96">
			<Field.Label for="textarea">Comment</Field.Label>
			<InputGroup.Root>
				<InputGroup.Textarea
					id="textarea"
					bind:value={comment}
					maxlength={280}
					placeholder="Write a comment"
				/>
				<InputGroup.Addon align="block-end">
					<InputGroup.Text>{comment.length}/280</InputGroup.Text>
					<InputGroup.Button variant="default" size="sm" class="ml-auto">Post</InputGroup.Button>
				</InputGroup.Addon>
			</InputGroup.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<Field.Field class="w-80">
			<Field.Label for="disabled">Search notes</Field.Label>
			<InputGroup.Root data-disabled="true">
				<InputGroup.Input id="disabled" type="search" placeholder="Search…" disabled />
				<InputGroup.Addon>
					<SearchIcon />
				</InputGroup.Addon>
				<InputGroup.Addon align="inline-end">
					<InputGroup.Button size="icon-xs" aria-label="Clear" disabled>
						<XIcon />
					</InputGroup.Button>
				</InputGroup.Addon>
			</InputGroup.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field data-invalid={true} class="w-80">
			<Field.Label for="invalid">Email</Field.Label>
			<InputGroup.Root>
				<InputGroup.Input
					id="invalid"
					type="email"
					value="not-an-email"
					aria-invalid="true"
					aria-describedby="invalid-error"
				/>
				<InputGroup.Addon>
					<MailIcon />
				</InputGroup.Addon>
			</InputGroup.Root>
			<Field.Error id="invalid-error">
				Enter an email address in the form name@example.com.
			</Field.Error>
		</Field.Field>
	{/snippet}
</Story>
