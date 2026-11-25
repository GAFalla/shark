<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
</script>

<main class="mx-auto flex min-h-screen max-w-md items-center p-6">
	<Card.Root class="w-full">
		<Card.Header>
			<h1 class="text-2xl font-semibold">shark</h1>
			<Card.Description>
				The UI kit is installed. Run <code class="font-mono">pnpm storybook</code> to browse the components.
			</Card.Description>
		</Card.Header>
		<Card.Footer>
			<Button href="https://svelte.dev/docs/kit">SvelteKit docs</Button>
		</Card.Footer>
	</Card.Root>
</main>
