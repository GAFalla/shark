<script lang="ts">
	import ListSkeleton from '#lib/components/loading/list-skeleton.svelte';
	import SlowSection from '#lib/components/loading/slow-section.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { FakeQuery } from '../fake-query.svelte.ts';

	// For the "Waiting and failure" stories: a slow section to try out, with a pretend server that
	// takes two seconds to answer.
	let failNext = false;
	const tasks = ['Find the moth in relay 70', 'Book the room for Thursday', 'Order more tape'];
	const query = new FakeQuery<string[]>((self) => {
		const fail = failNext;
		failNext = false;
		setTimeout(() => {
			if (fail) {
				self.fail({ status: 500, message: 'Something went wrong.', reference: 'K7Q2-M9XD' });
			} else {
				self.succeed(tasks);
			}
		}, 2000);
	});
	void query.refresh();

	function load({ again, fail }: { again: boolean; fail: boolean }) {
		if (query.loading) return;
		failNext = fail;
		if (!again) query.reset();
		// The section shows the failure.
		query.refresh().catch(() => undefined);
	}
</script>

<div class="grid max-w-md gap-section">
	<div class="flex flex-wrap gap-2">
		<Button variant="outline" size="sm" onclick={() => load({ again: false, fail: false })}>
			Load from nothing
		</Button>
		<Button variant="outline" size="sm" onclick={() => load({ again: false, fail: true })}>
			Fail to load
		</Button>
		<Button variant="outline" size="sm" onclick={() => load({ again: true, fail: false })}>
			Update
		</Button>
		<Button variant="outline" size="sm" onclick={() => load({ again: true, fail: true })}>
			Fail to update
		</Button>
	</div>
	<SlowSection title="Open tasks" {query}>
		{#snippet skeleton()}<ListSkeleton description={false} />{/snippet}
		{#snippet children(list: string[])}
			<Item.Group class="gap-2">
				{#each list as task (task)}
					<Item.Root variant="outline" size="sm" role="listitem">
						<Item.Content><Item.Title>{task}</Item.Title></Item.Content>
					</Item.Root>
				{/each}
			</Item.Group>
		{/snippet}
	</SlowSection>
</div>
