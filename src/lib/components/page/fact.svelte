<!--
@component
One detail in a Fact list: its name, and its value as text, a link or a Badge. The value goes
under the name when the page is narrow.
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div class="grid gap-1 @md:grid-cols-3 @md:gap-4">
	<dt class="text-body text-muted-foreground">{label}</dt>
	<dd class="text-body wrap-anywhere @md:col-span-2">{@render children()}</dd>
</div>
