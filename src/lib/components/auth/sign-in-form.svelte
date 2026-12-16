<!--
@component
The form on the sign-in page. It says the same thing whether the address or the password is
wrong, and goes back to the page the person was heading for.
-->

<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { signIn } from '#lib/auth.remote.ts';
	import { signInSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';

	/** The page to go back to after signing in, from the sign-in address. */
	let { returnTo = '' }: { returnTo?: string } = $props();

	const { email, _password, redirectTo } = signIn.fields;
	// Issues that belong to the form as a whole, such as a wrong password.
	const formIssues = $derived(signIn.fields.allIssues()?.filter((issue) => !issue.path.length));
</script>

<Card.Root class="w-full max-w-sm">
	<Card.Header>
		<Card.Title>{m.sign_in_heading()}</Card.Title>
		<Card.Description>{m.sign_in_description()}</Card.Description>
	</Card.Header>
	<form
		{...signIn.enhance(async (form) => {
			// The form keeps what was typed while the tab is open: once it has worked, forget the
			// password rather than keep it for the rest of the visit.
			if (await form.submit()) form.fields.set({});
		})}
		{@attach formValidation(signIn, signInSchema)}
		novalidate
		class="flex flex-col gap-gutter"
	>
		<Card.Content class="grid gap-stack">
			<Input {...redirectTo.as('hidden', returnTo)} />
			{#each formIssues as issue (issue.message)}
				<p class="text-body text-destructive" role="alert">{issue.message}</p>
			{/each}

			<FormField label={m.field_email()} issues={email.issues()}>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="email" {...email.as('email')} />
				{/snippet}
			</FormField>

			<FormField label={m.field_password()} issues={_password.issues()}>
				{#snippet aside()}
					<Button variant="link" size="sm" href={resolve('/(public)/forgot-password')}>
						{m.sign_in_forgot_password()}
					</Button>
				{/snippet}
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="current-password" {..._password.as('password')} />
				{/snippet}
			</FormField>
		</Card.Content>
		<Card.Footer class="grid gap-3">
			<Button type="submit" disabled={!!signIn.pending}>
				{#if signIn.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
				{signIn.pending ? m.sign_in_pending() : m.sign_in_submit()}
			</Button>
			<p class="text-center text-body text-muted-foreground">
				{m.sign_in_no_account()}
				<Button variant="link" size="sm" href={resolve('/(public)/sign-up')}>
					{m.sign_in_create_account()}
				</Button>
			</p>
		</Card.Footer>
	</form>
</Card.Root>
