<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	// What to say for the errors a visitor is likely to meet. Anything else shows the error's own
	// message, which for unexpected errors is SvelteKit's generic "Internal Error".
	const known: Record<number, { title: string; message: string }> = {
		401: { title: m.error_unauthorized_title(), message: m.error_unauthorized_message() },
		403: { title: m.error_forbidden_title(), message: m.error_forbidden_message() },
		404: { title: m.error_not_found_title(), message: m.error_not_found_message() }
	};

	const details = $derived(
		known[page.status] ?? { title: m.error_generic_title(), message: page.error?.message ?? '' }
	);
</script>

<svelte:head>
	<title>{m.page_title({ page: details.title })}</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md items-center p-gutter">
	<Card.Root class="w-full">
		<Card.Header>
			<p class="text-caption text-muted-foreground">{m.error_heading({ status: page.status })}</p>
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
					{m.error_sign_in()}
				</Button>
			{:else}
				<Button href={resolve('/(app)')} data-sveltekit-reload>{m.error_home()}</Button>
			{/if}
		</Card.Footer>
	</Card.Root>
</main>
