<!--
@component
The form that creates an account. It is also the example of how every form checks what is typed:
quiet until a field is left, and gone as soon as the mistake is fixed.
-->

<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { signUp } from '#lib/auth.remote.ts';
	import { PASSWORD_MIN_LENGTH, signUpSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';

	const { name, email, _password } = signUp.fields;
	// Issues that belong to the form as a whole rather than to one field.
	const formIssues = $derived(signUp.fields.allIssues()?.filter((issue) => !issue.path.length));
</script>

<Card.Root class="w-full max-w-sm">
	<Card.Header>
		<Card.Title>{m.sign_up_heading()}</Card.Title>
		<Card.Description>{m.sign_up_description()}</Card.Description>
	</Card.Header>
	<form
		{...signUp.enhance(async (form) => {
			// The form keeps what was typed while the tab is open: once it has worked, forget it, so
			// coming back to sign up shows an empty form, not their password.
			if (await form.submit()) form.fields.set({});
		})}
		{@attach formValidation(signUp, signUpSchema)}
		novalidate
		class="flex flex-col gap-gutter"
	>
		<Card.Content class="grid gap-stack">
			{#each formIssues as issue (issue.message)}
				<p class="text-body text-destructive" role="alert">{issue.message}</p>
			{/each}

			<FormField label={m.field_name()} issues={name.issues()}>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="name" {...name.as('text')} />
				{/snippet}
			</FormField>

			<FormField label={m.field_email()} issues={email.issues()}>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="email" {...email.as('email')} />
				{/snippet}
			</FormField>

			<FormField
				label={m.field_password()}
				description={m.password_hint({ min: PASSWORD_MIN_LENGTH })}
				issues={_password.issues()}
			>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="new-password" {..._password.as('password')} />
				{/snippet}
			</FormField>
		</Card.Content>
		<Card.Footer class="grid gap-3">
			<Button type="submit" disabled={!!signUp.pending}>
				{#if signUp.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
				{signUp.pending ? m.sign_up_pending() : m.sign_up_submit()}
			</Button>
			<p class="text-center text-body text-muted-foreground">
				{m.sign_up_have_account()}
				<Button variant="link" size="sm" href={resolve('/(public)/sign-in')}>
					{m.sign_up_sign_in()}
				</Button>
			</p>
		</Card.Footer>
	</form>
</Card.Root>
