<script lang="ts">
	import { SkeletonText } from '#lib/components/ui/skeleton/index.js';
	import * as Table from '#lib/components/ui/table/index.js';

	// The placeholder for a Table. The column headings are known before the data is, so they are
	// shown as they will be.
	interface Props {
		/** The table's column headings. */
		columns: string[];
		/** How many rows the table usually has. */
		rows?: number;
	}
	let { columns, rows = 5 }: Props = $props();

	// Uneven, as text is, and the same each time.
	const widths = ['w-3/4', 'w-1/2', 'w-2/3'];
</script>

<Table.Root>
	<Table.Header>
		<Table.Row>
			{#each columns as column (column)}
				<Table.Head>{column}</Table.Head>
			{/each}
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each { length: rows }, row}
			<Table.Row>
				{#each columns as column, index (column)}
					<Table.Cell>
						<SkeletonText class={widths[(row + index) % widths.length]} />
					</Table.Cell>
				{/each}
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
