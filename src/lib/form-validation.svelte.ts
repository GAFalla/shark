import { tick } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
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
// - What they type is not lost, nor taken for saved when it is not (src/lib/unsaved-changes.svelte.ts).
//   A form is a draft unless it says otherwise: kept while they move around the app, with the
//   browser asking before the tab closes. A form that edits something already saved passes
//   `{ edits: true }`: leaving the page asks first, and leaving undoes the edit. A form where any
//   question would only get in the way passes `{ warnBeforeLeaving: false }`, and says why. The
//   changes count as sent once a submission ends without errors on its fields, or the form is
//   reset.
//
// It only ever checks in the browser (`preflightOnly`). Without it, SvelteKit sends each check to
// the server, where it runs the schema before the access wrapper and outside the rate limits: a
// request per keystroke that no one is allowed to refuse. src/validation-rules.db.spec.ts fails
// on a `validate()` or `preflight()` call anywhere else.

/** A Standard Schema, as remote forms take it, with the parts this uses. */
type Schema<Input> = {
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

/** The parts of a remote form this uses. */
type Form<Input> = {
	readonly pending: number;
	preflight(schema: Schema<Input>): unknown;
	validate(options: { preflightOnly: boolean }): Promise<void>;
};

type Options =
	/** Edits something already saved: leaving the page asks first, and undoes the edit. */
	| { edits: true; warnBeforeLeaving?: never }
	/** Asks nothing before the page is left, not even as the tab closes. Say why. */
	| { warnBeforeLeaving: false; edits?: never }
	| { edits?: never; warnBeforeLeaving?: never };

/**
 * What each form held when it was last sent, or when it first opened. A form keeps what was typed
 * for as long as the tab has the app loaded, so this is kept with it, not with the page: coming
 * back to a page with a draft must still count the draft as not sent.
 */
const sentValues = new WeakMap<object, string>();

/**
 * Checks the form with its schema as people fill it in, holding back what is said about empty
 * fields until a submission is refused, takes them to the first mistake when one is, and asks
 * before they leave with changes not sent.
 */
export function formValidation<Input>(
	form: Form<Input>,
	schema: Schema<Input>,
	options: Options = {}
): Attachment<HTMLFormElement> {
	const edits = options.edits === true;
	const warnBeforeLeaving = options.warnBeforeLeaving !== false;
	return (element) => {
		// Empty fields count from the moment the form is sent, so a check started just before (by
		// leaving the last field to click the button) cannot take back what the submission found.
		// They stop counting once a submission goes through, or the form is reset.
		let reportEmpty = false;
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
			},
			{ capture: true }
		);
		// Not while a submission is on its way: one that sends them elsewhere when it is done must not
		// be asked about. An edit is undone by a reset, which puts back what `field.as(…, saved)` says.
		const values = () =>
			JSON.stringify([...new FormData(element)].filter(([, value]) => typeof value === 'string'));
		const markSent = () => void sentValues.set(form, values());
		if (!sentValues.has(form)) markSent();
		const stopTracking = warnBeforeLeaving
			? trackUnsaved({
					unsaved: () => form.pending === 0 && values() !== sentValues.get(form),
					undo: edits
						? () => {
								element.reset();
							}
						: undefined
				})
			: () => {};

		const stopReset = on(element, 'reset', () => {
			reportEmpty = false;
			// The reset event comes before the fields are emptied.
			setTimeout(markSent);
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
				if (mistake === null) {
					markSent();
				} else if (matchMedia('(pointer: coarse)').matches) {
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
		};
	};
}

/** The schema, leaving out what it says about empty fields unless `reportEmpty()`. */
function holdingEmptyFields<Input>(
	schema: Schema<Input>,
	reportEmpty: () => boolean
): Schema<Input> {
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
