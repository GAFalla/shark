<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
</script>

<svelte:head>
	<title>{m.page_title({ page: m.check_email_heading() })}</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">{m.check_email_heading()}</h1>
			<Card.Description>
				{m.check_email_description()}
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<p class="text-body text-muted-foreground">
				{m.check_email_help()}
			</p>
		</Card.Content>
		<Card.Footer>
			<Button variant="outline" href={resolve('/(public)/sign-in')}>
				{m.check_email_sign_in()}
			</Button>
		</Card.Footer>
	</Card.Root>
</main>
