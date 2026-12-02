<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	// What to say for the errors a visitor is likely to meet. Anything else shows the error's own
	// message, which for unexpected errors is SvelteKit's generic "Internal Error".
	const known: Record<number, { title: string; message: string }> = {
		401: { title: 'Your session has ended', message: 'Sign in again to carry on.' },
		403: { title: 'No access', message: 'Your account does not have access to this.' },
		404: { title: 'Page not found', message: 'There is nothing at this address.' }
	};

	const details = $derived(
		known[page.status] ?? { title: 'Something went wrong', message: page.error?.message ?? '' }
	);
</script>

<svelte:head>
	<title>{details.title} · shark</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md items-center p-gutter">
	<Card.Root class="w-full">
		<Card.Header>
			<p class="text-caption text-muted-foreground">Error {page.status}</p>
			<h1 class="text-heading">{details.title}</h1>
			<Card.Description>{details.message}</Card.Description>
		</Card.Header>
		<Card.Footer class="gap-2">
			{#if page.status === 401}
				<!-- A full page load, so the server sees the missing session and shows the form. Signing in
					there comes back to this page. -->
				<Button
					href={resolve(
						`/(public)/sign-in?redirectTo=${encodeURIComponent(page.url.pathname + page.url.search)}`
					)}
					data-sveltekit-reload
				>
					Sign in
				</Button>
			{:else}
				<Button href={resolve('/(app)')} data-sveltekit-reload>Go to the home page</Button>
			{/if}
		</Card.Footer>
	</Card.Root>
</main>
