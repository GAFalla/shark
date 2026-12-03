<script lang="ts">
	import SignUpForm from '#lib/components/auth/sign-up-form.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.page_title({ page: m.sign_up_heading() })}</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-gutter">
	<h1 class="sr-only">{m.sign_up_heading()}</h1>
	<SignUpForm />
</main>
