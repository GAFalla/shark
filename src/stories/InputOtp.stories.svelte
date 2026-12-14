<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import { REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS } from 'bits-ui';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputOTP from '#lib/components/ui/input-otp/index.js';
	import type { Cell } from '#lib/components/ui/input-otp/index.js';

	const { Story } = defineMeta({
		title: 'UI/Input OTP',
		component: InputOTP.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText('Verification code');
		await userEvent.click(input);
		await userEvent.keyboard('482913');
		await expect(input).toHaveValue('482913');
		// Each slot shows its digit.
		const slots = canvasElement.querySelectorAll('[data-slot="input-otp-slot"]');
		await expect([...slots].map((slot) => slot.textContent.trim()).join('')).toBe('482913');
	}}
>
	{#snippet template()}
		<Field.Field class="w-fit">
			<Field.Label for="default-code">Verification code</Field.Label>
			<InputOTP.Root inputId="default-code" maxlength={6} aria-describedby="default-code-hint">
				{#snippet children({ cells }: { cells: Cell[] })}
					<InputOTP.Group>
						{#each cells as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
			<Field.Description id="default-code-hint">
				We sent it to your email address.
			</Field.Description>
		</Field.Field>
	{/snippet}
</Story>

<Story name="With separator">
	{#snippet template()}
		<Field.Field class="w-fit">
			<Field.Label for="separator-code">Verification code</Field.Label>
			<InputOTP.Root inputId="separator-code" maxlength={6}>
				{#snippet children({ cells }: { cells: Cell[] })}
					<InputOTP.Group>
						{#each cells.slice(0, 3) as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
					<InputOTP.Separator />
					<InputOTP.Group>
						{#each cells.slice(3, 6) as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story
	name="Digits only"
	play={async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText('PIN');
		await userEvent.click(input);
		await userEvent.keyboard('1a2b');
		await expect(input).toHaveValue('12');
	}}
>
	{#snippet template()}
		<Field.Field class="w-fit">
			<Field.Label for="digits-code">PIN</Field.Label>
			<InputOTP.Root inputId="digits-code" maxlength={4} pattern={REGEXP_ONLY_DIGITS}>
				{#snippet children({ cells }: { cells: Cell[] })}
					<InputOTP.Group>
						{#each cells as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Letters and digits">
	{#snippet template()}
		<Field.Field class="w-fit">
			<Field.Label for="alphanumeric-code">Recovery code</Field.Label>
			<InputOTP.Root
				inputId="alphanumeric-code"
				maxlength={6}
				pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
				inputmode="text"
				value="K7Q2M9"
			>
				{#snippet children({ cells }: { cells: Cell[] })}
					<InputOTP.Group>
						{#each cells.slice(0, 3) as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
					<InputOTP.Separator />
					<InputOTP.Group>
						{#each cells.slice(3, 6) as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<Field.Field class="w-fit">
			<Field.Label for="disabled-code">Verification code</Field.Label>
			<InputOTP.Root inputId="disabled-code" maxlength={6} value="482913" disabled>
				{#snippet children({ cells }: { cells: Cell[] })}
					<InputOTP.Group>
						{#each cells as cell, index (index)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
		</Field.Field>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field data-invalid={true} class="w-fit">
			<Field.Label for="invalid-code">Verification code</Field.Label>
			<InputOTP.Root
				inputId="invalid-code"
				maxlength={6}
				value="000000"
				aria-invalid="true"
				aria-describedby="invalid-code-error"
			>
				{#snippet children({ cells }: { cells: Cell[] })}
					<InputOTP.Group>
						{#each cells.slice(0, 3) as cell, index (index)}
							<InputOTP.Slot {cell} aria-invalid="true" />
						{/each}
					</InputOTP.Group>
					<InputOTP.Separator />
					<InputOTP.Group>
						{#each cells.slice(3, 6) as cell, index (index)}
							<InputOTP.Slot {cell} aria-invalid="true" />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
			<Field.Error id="invalid-code-error">
				That code is not right. Check it and try again.
			</Field.Error>
		</Field.Field>
	{/snippet}
</Story>
