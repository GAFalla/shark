// Kept in a .ts file, not the component's <script module>, so that the linter can see their types.

import { tv, type VariantProps } from 'tailwind-variants';

export const codeBlockVariants = tv({
	base: 'rounded-lg text-sm data-[size=sm]:text-xs has-[>[data-slot=code-block-content]:focus-visible]:ring-3 has-[>[data-slot=code-block-content]:focus-visible]:ring-ring/50 group/code-block relative flex w-full min-w-0 flex-col overflow-hidden',
	variants: {
		variant: {
			default:
				'border border-input text-foreground dark:bg-input/30 has-[>[data-slot=code-block-content]:focus-visible]:border-ring',
			destructive: 'border border-destructive/30 text-destructive dark:border-destructive/40'
		}
	},
	defaultVariants: {
		variant: 'default'
	}
});

export type CodeBlockVariant = VariantProps<typeof codeBlockVariants>['variant'];
export type CodeBlockSize = 'default' | 'sm';
