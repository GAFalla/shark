<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { requestPasswordReset } from '#lib/auth.remote.ts';
	import { forgotPasswordSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';

	const { email } = requestPasswordReset.fields;
	// Issues that belong to the form as a whole, such as the rate limit.
	const formIssues = $derived(
		requestPasswordReset.fields.allIssues()?.filter((issue) => !issue.path.length)
	);
</script>

<svelte:head>
	<title>{m.page_title({ page: m.forgot_password_title() })}</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">{m.forgot_password_heading()}</h1>
			<Card.Description>
				{m.forgot_password_description()}
			</Card.Description>
		</Card.Header>
		<form
			{...requestPasswordReset}
			{@attach formValidation(requestPasswordReset, forgotPasswordSchema, {
				// An address is quick to type again, and its links lead to the other sign-in pages.
				warnBeforeLeaving: false
			})}
			novalidate
			class="flex flex-col gap-gutter"
		>
			<Card.Content class="grid gap-stack">
				{#each formIssues as issue (issue.message)}
					<p class="text-body text-destructive" role="alert">{issue.message}</p>
				{/each}
				{#if requestPasswordReset.result?.sent}
					<p class="text-body" role="status">
						{m.forgot_password_sent()}
					</p>
				{/if}

				<FormField label={m.field_email()} issues={email.issues()}>
					{#snippet control(attributes)}
						<Input {...attributes} autocomplete="email" {...email.as('email')} />
					{/snippet}
				</FormField>
			</Card.Content>
			<Card.Footer class="grid gap-3">
				<Button type="submit" disabled={!!requestPasswordReset.pending}>
					{#if requestPasswordReset.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
					{requestPasswordReset.pending ? m.forgot_password_pending() : m.forgot_password_submit()}
				</Button>
				<p class="text-center text-body text-muted-foreground">
					{m.forgot_password_remembered()}
					<Button variant="link" size="sm" href={resolve('/(public)/sign-in')}>
						{m.forgot_password_sign_in()}
					</Button>
				</p>
			</Card.Footer>
		</form>
	</Card.Root>
</main>
