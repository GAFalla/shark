<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
</script>

<svelte:head>
	<title>Check your email · shark</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">Check your email</h1>
			<Card.Description>
				We have sent you a link to confirm your email address. Follow it to finish creating your
				account.
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<p class="text-body text-muted-foreground">
				Nothing after a few minutes? Check your spam folder, or sign in to be sent a new link.
			</p>
		</Card.Content>
		<Card.Footer>
			<Button variant="outline" href={resolve('/(public)/sign-in')}>Go to sign in</Button>
		</Card.Footer>
	</Card.Root>
</main>
