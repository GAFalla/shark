<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';

	// Asks whether to go on when something typed and not saved would be lost
	// (src/lib/unsaved-changes.svelte.ts). Staying is the safe answer, so focus starts on it: Enter
	// keeps what was typed, as Escape does.

	let { open = $bindable(false), onleave }: { open?: boolean; onleave: () => void } = $props();

	let stay = $state<HTMLElement | null>(null);
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Content
		onOpenAutoFocus={(event: Event) => {
			event.preventDefault();
			stay?.focus();
		}}
	>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.unsaved_title()}</AlertDialog.Title>
			<AlertDialog.Description>{m.unsaved_description()}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel bind:ref={stay}>{m.unsaved_stay()}</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={onleave}>
				{m.unsaved_leave()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
