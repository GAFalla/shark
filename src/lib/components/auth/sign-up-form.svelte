<script lang="ts">
	import { resolve } from '$app/paths';
	import { signUp } from '#lib/auth.remote.ts';
	import { signUpSchema } from '#lib/auth.schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	// Unique on the page and the same on server and client, for linking labels to fields.
	const uid = $props.id();
	const { name, email, _password } = signUp.fields;
	// Issues that belong to the form as a whole rather than to one field.
	const formIssues = $derived(signUp.fields.allIssues()?.filter((issue) => !issue.path.length));
</script>

<Card.Root class="w-full max-w-sm">
	<Card.Header>
		<Card.Title>Create an account</Card.Title>
		<Card.Description>Enter your details to get started.</Card.Description>
	</Card.Header>
	<form {...signUp.preflight(signUpSchema)} novalidate class="flex flex-col gap-gutter">
		<Card.Content class="grid gap-stack">
			{#each formIssues as issue (issue.message)}
				<p class="text-body text-destructive" role="alert">{issue.message}</p>
			{/each}

			<div class="grid gap-field">
				<Label for={`${uid}-name`}>Name</Label>
				<Input id={`${uid}-name`} autocomplete="name" {...name.as('text')} />
				{#each name.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>

			<div class="grid gap-field">
				<Label for={`${uid}-email`}>Email</Label>
				<Input id={`${uid}-email`} autocomplete="email" {...email.as('email')} />
				{#each email.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>

			<div class="grid gap-field">
				<Label for={`${uid}-password`}>Password</Label>
				<Input id={`${uid}-password`} autocomplete="new-password" {..._password.as('password')} />
				{#each _password.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{:else}
					<p class="text-body text-muted-foreground">At least 8 characters.</p>
				{/each}
			</div>
		</Card.Content>
		<Card.Footer class="grid gap-3">
			<Button type="submit" disabled={!!signUp.pending}>
				{signUp.pending ? 'Creating account…' : 'Create account'}
			</Button>
			<p class="text-center text-body text-muted-foreground">
				Already have an account?
				<Button variant="link" size="sm" href={resolve('/(public)/sign-in')}>Sign in</Button>
			</p>
		</Card.Footer>
	</form>
</Card.Root>
