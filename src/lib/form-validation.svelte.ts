import { tick } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';

// How every form with a schema checks what people type: `{@attach formValidation(signUp)}`.
//
// - As people fill it in, the form's preflight schema checks it in the browser. SvelteKit shows a
//   field's errors only once it has been typed in and left, so nobody is told an address is
//   wrong after its first letter; after that, and after a submission, errors follow the typing
//   and go as soon as the mistake is fixed.
// - When a submission fails with errors on its fields, focus moves to the first of them, so
//   someone using a screen reader hears what is wrong (src/lib/components/forms/form-field.svelte
//   links each field to its errors).
//
// It only ever checks in the browser (`preflightOnly`). Without it, SvelteKit sends each check to
// the server, where it runs the schema before the access wrapper and outside the rate limits: a
// request per keystroke that no one is allowed to refuse. src/validation-rules.db.spec.ts fails
// on a `validate()` call anywhere else.

/** The parts of a remote form this uses. */
type Form = {
	readonly pending: number;
	validate(options: { preflightOnly: boolean }): Promise<void>;
};

/** Checks the form as people fill it in, and takes them to the first mistake when it fails. */
export function formValidation(form: Form): Attachment<HTMLFormElement> {
	return (element) => {
		const check = () => void form.validate({ preflightOnly: true });
		const stopInput = on(element, 'input', check);
		const stopFocusOut = on(element, 'focusout', check);

		// A submission is over when nothing is pending any more: the browser's check refused it, or
		// the server answered. Its errors are on the page by the next tick.
		let submitting = false;
		$effect(() => {
			if (form.pending > 0) {
				submitting = true;
				return;
			}
			if (!submitting) return;
			submitting = false;
			void tick().then(() => {
				element.querySelector<HTMLElement>('[aria-invalid="true"]:not([type="hidden"])')?.focus();
			});
		});

		return () => {
			stopInput();
			stopFocusOut();
		};
	};
}
