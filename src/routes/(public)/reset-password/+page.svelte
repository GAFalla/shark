<script lang="ts">
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import PublicPage from '#lib/components/page/public-page.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import { resetPassword } from '#lib/auth.remote.ts';
	import { PASSWORD_MIN_LENGTH, resetPasswordSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';

	const { token, _password } = resetPassword.fields;
	// The token arrives in the link from the email.
	const linkToken = $derived(page.url.searchParams.get('token') ?? '');
	// Issues that belong to the form as a whole, such as an expired link.
	const formIssues = $derived(
		resetPassword.fields.allIssues()?.filter((issue) => !issue.path.length)
	);
</script>

<PublicPage title={m.reset_password_heading()} description={m.reset_password_description()}>
	<!-- Without the code from the email, the form can only fail: say so first. -->
	{#if linkToken}
		<form
			{...resetPassword}
			{@attach formValidation(resetPassword, resetPasswordSchema)}
			novalidate
			class="flex flex-col gap-gutter"
		>
			<Card.Content class="grid gap-stack">
				{#each formIssues as issue (issue.message)}
					<p class="text-body text-destructive" role="alert">{issue.message}</p>
				{/each}
				{#each token.issues() as issue (issue.message)}
					<p class="text-body text-destructive" role="alert">
						{m.reset_password_link_incomplete()}
						<span class="sr-only">{issue.message}</span>
					</p>
				{/each}

				<Input {...token.as('hidden', linkToken)} />

				<FormField
					label={m.field_new_password()}
					description={m.password_hint({ min: PASSWORD_MIN_LENGTH })}
					issues={_password.issues()}
				>
					{#snippet control(attributes)}
						<Input {...attributes} autocomplete="new-password" {..._password.as('password')} />
					{/snippet}
				</FormField>
			</Card.Content>
			<Card.Footer class="grid gap-3">
				<Button type="submit" disabled={!!resetPassword.pending}>
					{#if resetPassword.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
					{resetPassword.pending ? m.reset_password_pending() : m.reset_password_submit()}
				</Button>
				<p class="text-center text-body text-muted-foreground">
					{m.reset_password_link_broken()}
					<Button variant="link" size="sm" href={resolve('/(public)/forgot-password')}>
						{m.reset_password_ask_again()}
					</Button>
				</p>
			</Card.Footer>
		</form>
	{:else}
		<Card.Content>
			<Alert.Root role="alert">
				<CircleAlertIcon />
				<Alert.Description>{m.reset_password_link_incomplete()}</Alert.Description>
			</Alert.Root>
		</Card.Content>
		<Card.Footer>
			<Button href={resolve('/(public)/forgot-password')}>{m.reset_password_ask_again()}</Button>
		</Card.Footer>
	{/if}
</PublicPage>
