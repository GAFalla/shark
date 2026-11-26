<script lang="ts">
	import SignInForm from '#lib/components/auth/sign-in-form.svelte';
</script>

<svelte:head>
	<title>Sign in · shark</title>
</svelte:head>

<main class="flex min-h-screen items-center justify-center p-gutter">
	<h1 class="sr-only">Sign in</h1>
	<SignInForm />
</main>
