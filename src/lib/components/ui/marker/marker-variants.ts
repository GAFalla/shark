// Kept in a .ts file, not the component's <script module>, so that the linter can see their types.

import { tv, type VariantProps } from 'tailwind-variants';

export const markerVariants = tv({
	base: "gap-2 text-sm text-muted-foreground [a]:hover:text-foreground [a]:underline-offset-3 [a]:underline [button]:transition-colors [button]:hover:text-foreground [button]:disabled:pointer-events-none [button]:disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 min-h-4 text-left group/marker relative flex w-full items-center",
	variants: {
		variant: {
			default: '',
			separator:
				'before:h-px before:min-w-0 before:flex-1 before:bg-border after:h-px after:min-w-0 after:flex-1 after:bg-border before:mr-1 after:ml-1',
			border: 'border-b border-border pb-2'
		}
	},
	defaultVariants: {
		variant: 'default'
	}
});

export type MarkerVariant = VariantProps<typeof markerVariants>['variant'];
