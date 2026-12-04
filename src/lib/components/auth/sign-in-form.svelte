<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { signIn } from '#lib/auth.remote.ts';
	import { signInSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	/** The page to go back to after signing in, from the sign-in address. */
	let { returnTo = '' }: { returnTo?: string } = $props();

	// Unique on the page and the same on server and client, for linking labels to fields.
	const uid = $props.id();
	const { email, _password, redirectTo } = signIn.fields;
	// Issues that belong to the form as a whole, such as a wrong password.
	const formIssues = $derived(signIn.fields.allIssues()?.filter((issue) => !issue.path.length));
</script>

<Card.Root class="w-full max-w-sm">
	<Card.Header>
		<Card.Title>{m.sign_in_heading()}</Card.Title>
		<Card.Description>{m.sign_in_description()}</Card.Description>
	</Card.Header>
	<form {...signIn.preflight(signInSchema)} novalidate class="flex flex-col gap-gutter">
		<Card.Content class="grid gap-stack">
			<Input {...redirectTo.as('hidden', returnTo)} />
			{#each formIssues as issue (issue.message)}
				<p class="text-body text-destructive" role="alert">{issue.message}</p>
			{/each}

			<div class="grid gap-field">
				<Label for="{uid}-email">{m.field_email()}</Label>
				<Input id="{uid}-email" autocomplete="email" {...email.as('email')} />
				{#each email.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>

			<div class="grid gap-field">
				<div class="flex items-center justify-between">
					<Label for="{uid}-password">{m.field_password()}</Label>
					<Button variant="link" size="sm" href={resolve('/(public)/forgot-password')}>
						{m.sign_in_forgot_password()}
					</Button>
				</div>
				<Input id="{uid}-password" autocomplete="current-password" {..._password.as('password')} />
				{#each _password.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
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
