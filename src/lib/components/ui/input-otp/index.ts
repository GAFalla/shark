import Group from './input-otp-group.svelte';
import Separator from './input-otp-separator.svelte';
import Slot from './input-otp-slot.svelte';
import type { PinInput } from 'bits-ui';
import Root from './input-otp.svelte';

/**
 * One cell of the code, as the Root's `children` snippet hands them out. The linter cannot see
 * the snippet's types through the .svelte component, so name them where `cells` is used:
 * `{#snippet children({ cells }: { cells: Cell[] })}`.
 */
export type Cell = PinInput.CellProps['cell'];

export {
	Root,
	Group,
	Slot,
	Separator,
	Root as InputOTP,
	Group as InputOTPGroup,
	Slot as InputOTPSlot,
	Separator as InputOTPSeparator
};
