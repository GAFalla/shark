<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { CalendarDate } from '@internationalized/date';
	import { expect, userEvent, within } from 'storybook/test';
	import { RangeCalendar } from '#lib/components/ui/range-calendar/index.js';
	import type { DateRange } from 'bits-ui';

	const { Story } = defineMeta({
		title: 'UI/Range calendar',
		component: RangeCalendar,
		tags: ['autodocs']
	});

	// Fixed dates, never today, so the stories look the same every day.
	const start = new CalendarDate(2026, 3, 12);
	const range = { start, end: start.add({ days: 8 }) };
</script>

<script lang="ts">
	let value = $state<DateRange | undefined>({ start: undefined, end: undefined });
	let placeholder = $state(start);
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const first = canvas.getByRole('button', { name: /\b9 March 2026/ });
		const last = canvas.getByRole('button', { name: /13 March 2026/ });
		await expect(getComputedStyle(first).cursor).toBe('pointer');

		// The calendar is as wide as its days, however wide its container, so the arrows sit over them.
		// The last day of a week: a Sunday, since British weeks start on Monday.
		const sunday = canvas.getByRole('button', { name: /15 March 2026/ }).getBoundingClientRect();
		const arrow = canvas
			.getByRole('button', { name: m.ui_calendar_next() })
			.getBoundingClientRect();
		await expect(Math.abs(arrow.right - sunday.right)).toBeLessThanOrEqual(1);

		await userEvent.click(first);
		await userEvent.click(last);
		await expect(first).toHaveAttribute('data-selection-start');
		await expect(last).toHaveAttribute('data-selection-end');
		await expect(canvas.getByRole('button', { name: /11 March 2026/ })).toHaveAttribute(
			'data-range-middle'
		);
	}}
>
	{#snippet template()}
		<RangeCalendar bind:value bind:placeholder class="rounded-lg border" />
	{/snippet}
</Story>

<Story name="Selected range">
	{#snippet template()}
		<RangeCalendar value={range} placeholder={start} class="rounded-lg border" />
	{/snippet}
</Story>

<Story name="Two months">
	{#snippet template()}
		<RangeCalendar
			value={{ start, end: start.add({ days: 30 }) }}
			placeholder={start}
			numberOfMonths={2}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Month and year dropdowns">
	{#snippet template()}
		<RangeCalendar
			value={range}
			placeholder={start}
			captionLayout="dropdown"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(2030, 12, 31)}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Month dropdown">
	{#snippet template()}
		<RangeCalendar
			value={range}
			placeholder={start}
			captionLayout="dropdown-months"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(2030, 12, 31)}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Year dropdown">
	{#snippet template()}
		<RangeCalendar
			value={range}
			placeholder={start}
			captionLayout="dropdown-years"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(2030, 12, 31)}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Within limits">
	{#snippet template()}
		<RangeCalendar
			value={range}
			placeholder={start}
			minValue={start.subtract({ days: 5 })}
			maxValue={start.add({ days: 14 })}
			buttonVariant="outline"
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<RangeCalendar value={range} placeholder={start} disabled class="rounded-lg border" />
	{/snippet}
</Story>
