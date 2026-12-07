// A short code that names one unexpected error, such as `K7Q2-M9XD`. The visitor sees it on the
// error page and can quote it; the server logs it beside the error, so the two can be matched.
// It leaves out letters that are easy to misread (I, L, O, U), as Crockford's base 32 does.

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function newErrorReference() {
	const bytes = crypto.getRandomValues(new Uint8Array(8));
	const code = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
	return `${code.slice(0, 4)}-${code.slice(4)}`;
}
