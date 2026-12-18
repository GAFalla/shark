<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { CalendarDate, type DateValue } from '@internationalized/date';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Calendar from '#lib/components/ui/calendar/index.js';

	const { Story } = defineMeta({
		title: 'UI/Calendar',
		component: Calendar.Calendar,
		tags: ['autodocs']
	});

	// A fixed date, never today, so the stories look the same every day.
	const date = new CalendarDate(2026, 3, 12);
	const booked = Array.from({ length: 6 }, (_, i) => date.add({ days: i + 4 }));
	const withEvents = [date.subtract({ days: 9 }), date.add({ days: 3 }), date.add({ days: 11 })];

	function isBooked(day: DateValue) {
		return booked.some((bookedDay) => bookedDay.compare(day) === 0);
	}
</script>

<script lang="ts">
	let value = $state<DateValue | undefined>(date);
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText('March 2026')).toBeVisible();

		// The calendar is as wide as its days, however wide its container, so the arrows sit over them.
		// The last day of a week: a Sunday, since British weeks start on Monday.
		const sunday = canvas.getByRole('button', { name: /15 March 2026/ }).getBoundingClientRect();
		const arrow = canvas
			.getByRole('button', { name: m.ui_calendar_next() })
			.getBoundingClientRect();
		await expect(Math.abs(arrow.right - sunday.right)).toBeLessThanOrEqual(1);

		const day = canvas.getByRole('button', { name: /20 March 2026/ });
		await expect(getComputedStyle(day).cursor).toBe('pointer');
		await userEvent.click(day);
		await expect(day).toHaveAttribute('data-selected');

		const next = canvas.getByRole('button', { name: m.ui_calendar_next() });
		await expect(getComputedStyle(next).cursor).toBe('pointer');
		await userEvent.click(next);
		await expect(canvas.getByText('April 2026')).toBeVisible();
	}}
>
	{#snippet template()}
		<Calendar.Calendar type="single" bind:value class="rounded-lg border" />
	{/snippet}
</Story>

<!-- For dates far from today, which would take many presses of the arrows to reach. Set the
	first and last date, which decide the years offered. -->
<Story name="Month and year dropdowns">
	{#snippet template()}
		<Calendar.Calendar
			type="single"
			value={date}
			captionLayout="dropdown"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(2030, 12, 31)}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Month dropdown">
	{#snippet template()}
		<Calendar.Calendar
			type="single"
			value={date}
			captionLayout="dropdown-months"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(2030, 12, 31)}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Year dropdown">
	{#snippet template()}
		<Calendar.Calendar
			type="single"
			value={date}
			captionLayout="dropdown-years"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(2030, 12, 31)}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Two months">
	{#snippet template()}
		<Calendar.Calendar type="single" value={date} numberOfMonths={2} class="rounded-lg border" />
	{/snippet}
</Story>

<Story name="Outline navigation">
	{#snippet template()}
		<Calendar.Calendar
			type="single"
			value={date}
			buttonVariant="outline"
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Several dates">
	{#snippet template()}
		<Calendar.Calendar
			type="multiple"
			value={[date, date.add({ days: 2 }), date.add({ days: 9 })]}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<!-- For single days that cannot be picked, such as ones already taken. They stay on show, so
	people can see why their choice is limited. To rule out everything before or after a date,
	set limits instead. -->
<Story
	name="Booked dates"
	play={async ({ canvasElement }) => {
		const day = within(canvasElement).getByRole('button', { name: /16 March 2026/ });
		await expect(day).toHaveAttribute('data-unavailable');
	}}
>
	{#snippet template()}
		<Calendar.Calendar
			type="single"
			value={date}
			isDateUnavailable={isBooked}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<!-- For when only a stretch of time makes sense, such as the next two weeks. Check the date on
	the server too: this only guides the person. -->
<Story name="Within limits">
	{#snippet template()}
		<Calendar.Calendar
			type="single"
			value={date}
			minValue={date.subtract({ days: 5 })}
			maxValue={date.add({ days: 10 })}
			class="rounded-lg border"
		/>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<Calendar.Calendar type="single" value={date} disabled class="rounded-lg border" />
	{/snippet}
</Story>

<Story name="Custom day">
	{#snippet template()}
		<!-- Days with something on get a dot. Text added to a day would not be in its accessible name. -->
		<Calendar.Calendar type="single" value={date} class="rounded-lg border">
			{#snippet day({ day, outsideMonth }: { day: DateValue; outsideMonth: boolean })}
				<Calendar.Day>
					{day.day}
					{#if !outsideMonth && withEvents.some((event) => event.compare(day) === 0)}
						<span class="size-1 rounded-full bg-primary"></span>
					{/if}
				</Calendar.Day>
			{/snippet}
		</Calendar.Calendar>
	{/snippet}
</Story>
