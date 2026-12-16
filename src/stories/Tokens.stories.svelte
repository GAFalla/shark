<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';

	// Every role token defined in src/routes/layout.css, shown with the class that applies it.
	const text = [
		{ name: 'text-display', sample: 'Display' },
		{ name: 'text-heading', sample: 'Heading' },
		{ name: 'text-subheading', sample: 'Subheading' },
		{ name: 'text-body', sample: 'Body text, the size used inside components.' },
		{ name: 'text-caption', sample: 'Caption and fine print.' }
	];
	const shadows = ['shadow-raised', 'shadow-overlay', 'shadow-modal'];
	const layers = [
		{ name: 'z-raised', value: 10, use: 'Lift one element above its siblings' },
		{ name: 'z-sticky', value: 20, use: 'Sticky headers and page furniture' },
		{ name: 'z-overlay', value: 50, use: 'Dialog and Select popups (set by the components)' },
		{ name: 'z-toast', value: 60, use: 'Anything that must show above an open dialog' }
	];
	const durations = [
		{ name: 'duration-fast', value: '100ms' },
		{ name: 'duration-base', value: '200ms' },
		{ name: 'duration-slow', value: '300ms' }
	];
	const steps = [
		{ name: '1', bar: 'w-1' },
		{ name: '2', bar: 'w-2' },
		{ name: '3', bar: 'w-3' },
		{ name: '4', bar: 'w-4' },
		{ name: '6', bar: 'w-6' },
		{ name: '8', bar: 'w-8' },
		{ name: '12', bar: 'w-12' },
		{ name: '16', bar: 'w-16' }
	];
	const layout = [
		{ name: 'field', bar: 'w-field', use: 'Between a label, its control and its help text' },
		{ name: 'stack', bar: 'w-stack', use: 'Between fields or items in a group' },
		{ name: 'gutter', bar: 'w-gutter', use: 'Page edge, and between blocks inside a Card' },
		{ name: 'section', bar: 'w-section', use: 'Between major page sections' }
	];

	/**
	 * The named sizes, shadows, layers, speeds and spaces that every page is styled with, shown as
	 * they look. They are defined, with the reason for each, in `src/routes/layout.css`.
	 */
	const { Story } = defineMeta({ title: 'Design tokens', tags: ['autodocs'] });
</script>

<Story name="Typography">
	{#snippet template()}
		<div class="grid gap-4">
			{#each text as role (role.name)}
				<div class="grid gap-1">
					<p class={role.name}>{role.sample}</p>
					<code class="font-mono text-caption text-muted-foreground">{role.name}</code>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Elevation">
	{#snippet template()}
		<div class="flex flex-wrap gap-8 p-4">
			{#each shadows as shadow (shadow)}
				<div class={['flex size-32 items-center justify-center rounded-lg bg-card', shadow]}>
					<code class="font-mono text-caption">{shadow}</code>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Stacking layers">
	{#snippet template()}
		<div class="grid gap-2">
			{#each layers as layer (layer.name)}
				<div class="flex items-baseline gap-4 text-body">
					<code class="w-24 font-mono">{layer.name}</code>
					<span class="w-8 text-muted-foreground">{layer.value}</span>
					<span>{layer.use}</span>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Motion">
	{#snippet template()}
		<div class="grid gap-4">
			<p class="text-body text-muted-foreground">Hover a bar to see its speed.</p>
			{#each durations as duration (duration.name)}
				<div class="flex items-center gap-4 text-body">
					<code class="w-32 font-mono">{duration.name}</code>
					<span class="w-16 text-muted-foreground">{duration.value}</span>
					<div class="group w-64 rounded-md bg-muted">
						<div
							class={[
								'h-4 w-8 rounded-md bg-primary transition-all ease-standard group-hover:w-64',
								duration.name
							]}
						></div>
					</div>
				</div>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Spacing">
	{#snippet template()}
		<div class="grid gap-8">
			<div class="grid gap-2">
				<p class="text-subheading">Allowed steps</p>
				{#each steps as step (step.name)}
					<div class="flex items-center gap-4 text-body">
						<code class="w-24 font-mono">{step.name}</code>
						<div class={['h-4 rounded-sm bg-primary', step.bar]}></div>
					</div>
				{/each}
			</div>
			<div class="grid gap-2">
				<p class="text-subheading">Layout tokens</p>
				{#each layout as token (token.name)}
					<div class="flex items-center gap-4 text-body">
						<code class="w-24 font-mono">{token.name}</code>
						<div class={['h-4 rounded-sm bg-primary', token.bar]}></div>
						<span class="text-muted-foreground">{token.use}</span>
					</div>
				{/each}
			</div>
		</div>
	{/snippet}
</Story>
