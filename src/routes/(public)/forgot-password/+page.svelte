<script lang="ts">
	import { resolve } from '$app/paths';
	import { requestPasswordReset } from '#lib/auth.remote.ts';
	import { forgotPasswordSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	// Unique on the page and the same on server and client, for linking labels to fields.
	const uid = $props.id();
	const { email } = requestPasswordReset.fields;
	// Issues that belong to the form as a whole, such as the rate limit.
	const formIssues = $derived(
		requestPasswordReset.fields.allIssues()?.filter((issue) => !issue.path.length)
	);
</script>

<svelte:head>
	<title>Forgot password · shark</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">Forgot your password?</h1>
			<Card.Description>
				Enter your email and we will send you a link to set a new one.
			</Card.Description>
		</Card.Header>
		<form
			{...requestPasswordReset.preflight(forgotPasswordSchema)}
			novalidate
			class="flex flex-col gap-gutter"
		>
			<Card.Content class="grid gap-stack">
				{#each formIssues as issue (issue.message)}
					<p class="text-body text-destructive" role="alert">{issue.message}</p>
				{/each}
				{#if requestPasswordReset.result?.sent}
					<p class="text-body" role="status">
						If that address has an account, a link is on its way. It works for one hour.
					</p>
				{/if}

				<div class="grid gap-field">
					<Label for={`${uid}-email`}>Email</Label>
					<Input id={`${uid}-email`} autocomplete="email" {...email.as('email')} />
					{#each email.issues() as issue (issue.message)}
						<p class="text-body text-destructive">{issue.message}</p>
					{/each}
				</div>
			</Card.Content>
			<Card.Footer class="grid gap-3">
				<Button type="submit" disabled={!!requestPasswordReset.pending}>
					{requestPasswordReset.pending ? 'Sending…' : 'Send the link'}
				</Button>
				<p class="text-center text-body text-muted-foreground">
					Remembered it?
					<Button variant="link" size="sm" href={resolve('/(public)/sign-in')}>Sign in</Button>
				</p>
			</Card.Footer>
		</form>
	</Card.Root>
</main>
