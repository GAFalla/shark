<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';

	// For the "Waiting and failure" stories: what `withOverride` does on the notes page, without a
	// server. The note shows at once, and goes again if the server refuses it.
	interface Props {
		/** How long the pretend server takes to answer, in milliseconds. */
		delay?: number;
	}
	let { delay = 1500 }: Props = $props();

	let notes = $state(['Find the moth in relay 70']);

	function add(text: string, works: boolean) {
		notes.unshift(text);
		setTimeout(() => {
			if (works) {
				toast.success('Note added');
			} else {
				notes = notes.filter((note) => note !== text);
				toast.error('Could not add the note. Try again.');
			}
		}, delay);
	}
</script>

<div class="grid max-w-md gap-stack">
	<div class="flex gap-2">
		<Button
			disabled={notes.includes('Order more tape')}
			onclick={() => add('Order more tape', true)}
		>
			Add a note
		</Button>
		<Button
			variant="outline"
			disabled={notes.includes('This one fails')}
			onclick={() => add('This one fails', false)}
		>
			Add one that fails
		</Button>
	</div>
	<Item.Group class="gap-2">
		{#each notes as note (note)}
			<Item.Root variant="outline" size="sm" role="listitem">
				<Item.Content><Item.Title>{note}</Item.Title></Item.Content>
			</Item.Root>
		{/each}
	</Item.Group>
</div>
<Toaster />
