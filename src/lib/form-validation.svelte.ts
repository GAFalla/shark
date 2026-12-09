import { tick, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { SvelteMap } from 'svelte/reactivity';
import { page } from '$app/state';
import { trackUnsaved } from '#lib/unsaved-changes.svelte.ts';

// How every form with a schema checks what people type: `{@attach formValidation(signUp, signUpSchema)}`.
// It sets the form's check in the browser (its preflight schema), so a form never calls
// `preflight` itself.
//
// - As people fill it in, the schema checks it in the browser. SvelteKit shows a field's errors
//   only once it has been typed in and left, so nobody is told an address is wrong after its
//   first letter; after that, errors follow the typing and go as soon as the mistake is fixed.
// - An empty field is unfinished, not wrong: until a submission has been refused, nothing is said
//   about it. Someone clearing a field to type it again is not told off, and a mistake in what
//   they had typed goes as they clear it. Once a submission has been refused, empty fields are
//   reported too, until one goes through or the form is reset.
// - When a submission is refused, focus moves to the first field with an error, so someone using
//   a screen reader hears what is wrong (src/lib/components/forms/form-field.svelte links each
//   field to its errors). On a phone or tablet the field is scrolled into view instead: focusing
//   it would bring up the keyboard over the error beneath it.
// - What happens to something typed and not sent follows from where the form is, and from nothing
//   else, so no form has a setting to get wrong and nothing is guessed from what its fields hold
//   (src/lib/unsaved-changes.svelte.ts). A form has changes while a field differs from what it
//   opened with, so a save that fails leaves them changed.
//   - On a page, it is a draft of something new, such as a note. Found again it can only be read
//     as not sent, so it is kept while they move around the app, and nothing asks. A form that
//     changes something saved would look saved when found again, so it never sits on a page:
//     src/validation-rules.db.spec.ts ("where forms live") fails on one that does.
//   - In a dialog, closing the dialog forgets it, without asking.
//   A form that stays on the page is emptied once it has been sent, unless they have typed
//   something else while it was on its way: that is the start of the next one, and stays.
//   A password never counts as a change, and a form with one is forgotten when it is left. So is
//   every form on the public pages. Closing the tab with a draft anywhere gets the browser's own
//   question.
//
// It only ever checks in the browser (`preflightOnly`). Without it, SvelteKit sends each check to
// the server, where it runs the schema before the access wrapper and outside the rate limits: a
// request per keystroke that no one is allowed to refuse. src/validation-rules.db.spec.ts fails
// on a `validate()` or `preflight()` call anywhere else.

/** A Standard Schema, as remote forms take it, with the parts this uses. */
export type FormSchema<Input> = {
	readonly '~standard': {
		readonly version: 1;
		readonly vendor: string;
		readonly validate: (value: unknown) => Result | Promise<Result>;
		readonly types?: { readonly input: Input; readonly output: unknown };
	};
};

type Result =
	{ readonly value: unknown; readonly issues?: undefined } | { readonly issues: readonly Issue[] };

type Issue = {
	readonly message: string;
	readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[];
};

/** Drafts left on a page that is no longer open, each with the function that stops tracking it. */
const waiting = new SvelteMap<object, () => void>();

/** The parts of a remote form this uses. */
export type ValidatedForm<Input> = {
	readonly pending: number;
	readonly fields: { set(input: Record<string, never>): unknown };
	preflight(schema: FormSchema<Input>): unknown;
	validate(options: { preflightOnly: boolean }): Promise<void>;
};

/**
 * Checks the form with its schema as people fill it in, holding back what is said about empty
 * fields until a submission is refused, takes them to the first mistake when one is, and keeps or
 * forgets what was typed and not sent, by where the form is.
 */
export function formValidation<Input>(
	form: ValidatedForm<Input>,
	schema: FormSchema<Input>
): Attachment<HTMLFormElement> {
	return (element) => {
		// Empty fields count from the moment the form is sent, so a check started just before (by
		// leaving the last field to click the button) cannot take back what the submission found.
		// They stop counting once a submission goes through, or the form is reset.
		let reportEmpty = false;
		// What the form held when it was last sent, to tell whether they have typed since.
		let sent: string | null = null;
		form.preflight(holdingEmptyFields(schema, () => reportEmpty));

		const check = () => void form.validate({ preflightOnly: true });
		const stopInput = on(element, 'input', check);
		const stopFocusOut = on(element, 'focusout', check);
		// Capture, to run before SvelteKit's own listener checks the submission.
		const stopSubmit = on(
			element,
			'submit',
			() => {
				reportEmpty = true;
				sent = entries(element);
			},
			{ capture: true }
		);
		const kind =
			element.closest('[role="dialog"], [role="alertdialog"]') !== null ? 'dialog' : 'draft';
		// Only a draft is kept, and only where it is safe to: no password, and not on a public page,
		// which the next person to sign in on this tab may also open.
		const kept =
			kind === 'draft' &&
			element.querySelector('input[type="password"]') === null &&
			!untrack(() => page.route.id ?? '').startsWith('/(public)');

		// A dialog's form opens afresh each time: forgetting what was typed (below, as it closes) leaves
		// what was said about it, which a reset takes away.
		if (kind === 'dialog') element.reset();

		// This form is on the page again: it speaks for its own draft from here.
		untrack(() => waiting.get(form))?.();
		waiting.delete(form);
		// Not while a submission is on its way: one that sends them elsewhere when it is done must not
		// be asked about.
		const stopTracking = trackUnsaved({
			kind,
			unsaved: () => form.pending === 0 && changed(element),
			discard: () => element.reset()
		});

		const stopReset = on(element, 'reset', (event) => {
			reportEmpty = false;
			// A form is emptied once it has been sent (`form.element.reset()` in its `enhance`
			// callback, which is still running, so the form is still pending). If they have typed
			// something else while it was on its way, that stays: it is the start of the next one.
			if (form.pending > 0 && sent !== null && entries(element) !== sent) event.preventDefault();
		});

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
				const mistake = element.querySelector<HTMLElement>(
					'[aria-invalid="true"]:not([type="hidden"])'
				);
				reportEmpty = mistake !== null;
				if (mistake === null) return;
				if (matchMedia('(pointer: coarse)').matches) {
					const field = mistake.closest('[data-slot="field"]') ?? mistake;
					const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
					field.scrollIntoView({ block: 'center', behavior: still ? 'instant' : 'smooth' });
				} else {
					mistake.focus();
				}
			});
		});

		return () => {
			stopInput();
			stopFocusOut();
			stopSubmit();
			stopReset();
			stopTracking();
			// A remote form keeps what was typed for as long as the tab has the app loaded.
			const forget = () => {
				waiting.get(form)?.();
				waiting.delete(form);
				form.fields.set({});
			};
			if (kept && changed(element)) {
				// The draft waits for them, and still counts if the tab closes from another page.
				waiting.set(form, trackUnsaved({ kind, unsaved: () => true, discard: forget }));
			} else {
				// So the form opens next time with what is saved, and no password stays in memory.
				forget();
			}
		};
	};
}

/** The schema, leaving out what it says about empty fields unless `reportEmpty()`. */
function holdingEmptyFields<Input>(
	schema: FormSchema<Input>,
	reportEmpty: () => boolean
): FormSchema<Input> {
	return {
		'~standard': {
			version: schema['~standard'].version,
			vendor: schema['~standard'].vendor,
			validate: (value) => {
				const hold = (result: Result): Result =>
					result.issues === undefined || reportEmpty()
						? result
						: { issues: result.issues.filter((issue) => !isEmpty(valueAt(value, issue.path))) };
				const result = schema['~standard'].validate(value);
				return result instanceof Promise ? result.then(hold) : hold(result);
			}
		}
	};
}

/** Everything the form would send, as text to compare. A file counts by its name and size. */
function entries(element: HTMLFormElement) {
	return JSON.stringify(
		[...new FormData(element)].map(([name, value]) => [
			name,
			typeof value === 'string' ? value : [value.name, value.size]
		])
	);
}

/**
 * Whether a field differs from what the form opened with, which is what a reset would put back.
 * Hidden values and buttons are not typed; passwords are left out on purpose.
 */
function changed(element: HTMLFormElement) {
	return [...element.elements].some((control) => {
		if (control instanceof HTMLTextAreaElement) return control.value !== control.defaultValue;
		if (control instanceof HTMLSelectElement)
			return [...control.options].some((option) => option.selected !== option.defaultSelected);
		if (!(control instanceof HTMLInputElement)) return false;
		switch (control.type) {
			case 'checkbox':
			case 'radio':
				return control.checked !== control.defaultChecked;
			case 'file':
				return (control.files?.length ?? 0) > 0;
			case 'hidden':
			case 'password':
			case 'submit':
			case 'reset':
			case 'button':
			case 'image':
				return false;
			default:
				return control.value !== control.defaultValue;
		}
	});
}

function valueAt(data: unknown, path: Issue['path'] = []): unknown {
	let value = data;
	for (const segment of path) {
		const key = typeof segment === 'object' ? segment.key : segment;
		value =
			typeof value === 'object' && value !== null
				? (value as Record<PropertyKey, unknown>)[key]
				: undefined;
	}
	return value;
}

function isEmpty(value: unknown) {
	if (value === undefined || value === null) return true;
	if (typeof value === 'string') return value.trim() === '';
	return Array.isArray(value) && value.length === 0;
}
