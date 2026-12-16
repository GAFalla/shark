<!--
@component
Asks whether to go on when something typed and not sent would be lost. The safe answer has focus.
Pages do not open it themselves: they call `discardingUnsaved`.

The end-to-end test in `src/routes/(app)/workspaces.e2e.ts` shows it doing that.
-->

<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';

	// Asks whether to go on when something typed and not saved would be lost
	// (src/lib/unsaved-changes.svelte.ts). Going back is the safe answer, so focus starts on it: Enter
	// keeps what was typed, as Escape does.

	type Props = {
		open?: boolean;
		/** What the button that goes on says, naming what they were doing: "Discard and switch". */
		goOn: string;
		onleave: () => void;
	};

	let { open = $bindable(false), goOn, onleave }: Props = $props();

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
				{goOn}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
