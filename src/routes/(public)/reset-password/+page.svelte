<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { resetPassword } from '#lib/auth.remote.ts';
	import { resetPasswordSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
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
	<title>Set a new password · shark</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">Set a new password</h1>
			<Card.Description>
				You will be signed out everywhere and can then sign in with it.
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
						This link is not complete. Open it again from the email.
						<span class="sr-only">{issue.message}</span>
					</p>
				{/each}

				<Input {...token.as('hidden', linkToken)} />

				<div class="grid gap-field">
					<Label for={`${uid}-password`}>New password</Label>
					<Input id={`${uid}-password`} autocomplete="new-password" {..._password.as('password')} />
					<p class="text-caption text-muted-foreground">At least 8 characters.</p>
					{#each _password.issues() as issue (issue.message)}
						<p class="text-body text-destructive">{issue.message}</p>
					{/each}
				</div>
			</Card.Content>
			<Card.Footer class="grid gap-3">
				<Button type="submit" disabled={!!resetPassword.pending}>
					{resetPassword.pending ? 'Saving…' : 'Set password'}
				</Button>
				<p class="text-center text-body text-muted-foreground">
					Link not working?
					<Button variant="link" size="sm" href={resolve('/(public)/forgot-password')}>
						Ask for a new one
					</Button>
				</p>
			</Card.Footer>
		</form>
	</Card.Root>
</main>
