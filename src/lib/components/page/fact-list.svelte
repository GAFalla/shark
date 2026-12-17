<!--
@component
The details of one thing, each a name and a value, such as who owns it and when it is due. Each
is a Fact. For the same details of many things, use a Table.
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<dl class="grid gap-3">{@render children()}</dl>
