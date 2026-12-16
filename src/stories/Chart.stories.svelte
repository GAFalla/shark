<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { AreaChart, BarChart, LineChart, PieChart } from 'layerchart';
	import { expect, within } from 'storybook/test';
	import * as Chart from '#lib/components/ui/chart/index.js';

	const { Story } = defineMeta({
		title: 'UI/Chart',
		component: Chart.Container,
		tags: ['autodocs']
	});

	const visits = [
		{ month: 'January', date: new Date(2026, 0, 1), desktop: 186, mobile: 80 },
		{ month: 'February', date: new Date(2026, 1, 1), desktop: 305, mobile: 200 },
		{ month: 'March', date: new Date(2026, 2, 1), desktop: 237, mobile: 120 },
		{ month: 'April', date: new Date(2026, 3, 1), desktop: 73, mobile: 190 },
		{ month: 'May', date: new Date(2026, 4, 1), desktop: 209, mobile: 130 },
		{ month: 'June', date: new Date(2026, 5, 1), desktop: 214, mobile: 140 }
	];

	const visitsConfig = {
		desktop: { label: 'Desktop', color: 'var(--chart-1)' },
		mobile: { label: 'Mobile', color: 'var(--chart-2)' }
	} satisfies Chart.ChartConfig;

	const series = [
		{ key: 'desktop', label: visitsConfig.desktop.label, color: visitsConfig.desktop.color },
		{ key: 'mobile', label: visitsConfig.mobile.label, color: visitsConfig.mobile.color }
	];

	const browsers = [
		{ browser: 'chrome', visitors: 275, color: 'var(--color-chrome)' },
		{ browser: 'safari', visitors: 200, color: 'var(--color-safari)' },
		{ browser: 'firefox', visitors: 187, color: 'var(--color-firefox)' },
		{ browser: 'edge', visitors: 173, color: 'var(--color-edge)' },
		{ browser: 'other', visitors: 90, color: 'var(--color-other)' }
	];

	const browsersConfig = {
		visitors: { label: 'Visitors' },
		chrome: { label: 'Chrome', color: 'var(--chart-1)' },
		safari: { label: 'Safari', color: 'var(--chart-2)' },
		firefox: { label: 'Firefox', color: 'var(--chart-3)' },
		edge: { label: 'Edge', color: 'var(--chart-4)' },
		other: { label: 'Other', color: 'var(--chart-5)' }
	} satisfies Chart.ChartConfig;

	const shortMonth = (date: Date) => date.toLocaleDateString('en-GB', { month: 'short' });
</script>

<!-- Compares amounts side by side, such as months or teams. Start here: lengths are the easiest
	shape to compare. -->
<Story
	name="Bar"
	play={async ({ canvasElement }) => {
		const figure = within(canvasElement).getByText('Visits, January to June').closest('figure');
		if (!figure) throw new Error('The chart is not in a figure');
		await expect(figure.querySelector('svg')).not.toBeNull();
		// The legend comes a moment after the bars.
		await expect(await within(figure).findByText('Desktop')).toBeVisible();
		await expect(within(figure).getByText('Mobile')).toBeVisible();
	}}
>
	{#snippet template()}
		<figure class="grid w-full max-w-xl gap-2">
			<figcaption class="text-subheading">Visits, January to June</figcaption>
			<Chart.Container config={visitsConfig} class="h-64 w-full">
				<BarChart
					data={visits}
					x="month"
					axis="x"
					seriesLayout="group"
					bandPadding={0.25}
					legend
					{series}
					props={{ xAxis: { format: (d: string) => d.slice(0, 3) } }}
				>
					{#snippet tooltip()}
						<Chart.Tooltip />
					{/snippet}
				</BarChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>

<!-- For when the total matters most and its parts second. Only the part at the bottom is easy to
	compare from bar to bar. -->
<Story name="Stacked bar">
	{#snippet template()}
		<figure class="grid w-full max-w-xl gap-2">
			<figcaption class="text-subheading">Visits by device, January to June</figcaption>
			<Chart.Container config={visitsConfig} class="h-64 w-full">
				<BarChart
					data={visits}
					x="month"
					axis="x"
					seriesLayout="stack"
					bandPadding={0.25}
					legend
					{series}
					props={{ xAxis: { format: (d: string) => d.slice(0, 3) } }}
				>
					{#snippet tooltip()}
						<Chart.Tooltip indicator="line" />
					{/snippet}
				</BarChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>

<!-- For long names, which have no room under upright bars, or for many of them. -->
<Story name="Horizontal bar">
	{#snippet template()}
		<figure class="grid w-full max-w-xl gap-2">
			<figcaption class="text-subheading">Desktop visits, January to June</figcaption>
			<Chart.Container config={visitsConfig} class="h-64 w-full">
				<BarChart
					data={visits}
					y="month"
					orientation="horizontal"
					axis="y"
					bandPadding={0.25}
					series={[series[0]]}
				>
					{#snippet tooltip()}
						<Chart.Tooltip hideLabel />
					{/snippet}
				</BarChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>

<!-- Shows how something changes over time, when the direction matters more than each amount. -->
<Story name="Line">
	{#snippet template()}
		<figure class="grid w-full max-w-xl gap-2">
			<figcaption class="text-subheading">Visits, January to June</figcaption>
			<Chart.Container config={visitsConfig} class="h-64 w-full">
				<LineChart
					data={visits}
					x="date"
					axis="x"
					legend
					points
					{series}
					props={{ xAxis: { format: shortMonth } }}
				>
					{#snippet tooltip()}
						<Chart.Tooltip indicator="dashed" labelFormatter={shortMonth} />
					{/snippet}
				</LineChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>

<!-- A line chart that also gives a sense of volume. With several series, a line chart is easier
	to read. -->
<Story name="Area">
	{#snippet template()}
		<figure class="grid w-full max-w-xl gap-2">
			<figcaption class="text-subheading">Visits by device, January to June</figcaption>
			<Chart.Container config={visitsConfig} class="h-64 w-full">
				<AreaChart
					data={visits}
					x="date"
					axis="x"
					seriesLayout="stack"
					legend
					{series}
					props={{
						area: { fillOpacity: 0.4, line: { class: 'stroke-1' } },
						xAxis: { format: shortMonth }
					}}
				>
					{#snippet tooltip()}
						<Chart.Tooltip labelFormatter={shortMonth} />
					{/snippet}
				</AreaChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>

<!-- Shows parts of one whole. Keep it to a few slices: more, or slices of nearly the same size,
	read better as bars. -->
<Story name="Pie">
	{#snippet template()}
		<figure class="grid w-full max-w-sm gap-2">
			<figcaption class="text-subheading">Visitors by browser</figcaption>
			<Chart.Container config={browsersConfig} class="aspect-square w-full">
				<PieChart
					data={browsers}
					key="browser"
					label={(d) => browsersConfig[d.browser as keyof typeof browsersConfig].label}
					value="visitors"
					c="color"
					legend
				>
					{#snippet tooltip()}
						<Chart.Tooltip hideLabel />
					{/snippet}
				</PieChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>

<!-- A pie with room in the middle, for the same few parts of a whole. -->
<Story name="Donut">
	{#snippet template()}
		<figure class="grid w-full max-w-sm gap-2">
			<figcaption class="text-subheading">Visitors by browser</figcaption>
			<Chart.Container config={browsersConfig} class="aspect-square w-full">
				<PieChart
					data={browsers}
					key="browser"
					label={(d) => browsersConfig[d.browser as keyof typeof browsersConfig].label}
					value="visitors"
					c="color"
					innerRadius={60}
					padAngle={0.02}
					legend
				>
					{#snippet tooltip()}
						<Chart.Tooltip hideLabel />
					{/snippet}
				</PieChart>
			</Chart.Container>
		</figure>
	{/snippet}
</Story>
