<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import { resetPassword } from '#lib/auth.remote.ts';
	import { PASSWORD_MIN_LENGTH, resetPasswordSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	// Unique on the page and the same on server and client, for linking labels to fields.
	const uid = $props.id();
	const { token, _password } = resetPassword.fields;
	// The token arrives in the link from the email.
	const linkToken = $derived(page.url.searchParams.get('token') ?? '');
	// Issues that belong to the form as a whole, such as an expired link.
	const formIssues = $derived(
		resetPassword.fields.allIssues()?.filter((issue) => !issue.path.length)
	);
</script>

<svelte:head>
	<title>{m.page_title({ page: m.reset_password_heading() })}</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">{m.reset_password_heading()}</h1>
			<Card.Description>
				{m.reset_password_description()}
			</Card.Description>
		</Card.Header>
		<form
			{...resetPassword.preflight(resetPasswordSchema)}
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

				<div class="grid gap-field">
					<Label for="{uid}-password">{m.field_new_password()}</Label>
					<Input id="{uid}-password" autocomplete="new-password" {..._password.as('password')} />
					<p class="text-caption text-muted-foreground">
						{m.password_hint({ min: PASSWORD_MIN_LENGTH })}
					</p>
					{#each _password.issues() as issue (issue.message)}
						<p class="text-body text-destructive">{issue.message}</p>
					{/each}
				</div>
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
	</Card.Root>
</main>
