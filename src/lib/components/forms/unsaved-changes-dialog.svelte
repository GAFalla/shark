<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';

	// Asks whether to leave a page with an edit not saved (src/lib/unsaved-changes.svelte.ts);
	// leaving undoes it. Staying is the safe answer, so focus starts on it: Enter keeps the edit, as
	// Escape does.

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
