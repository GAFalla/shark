// The light theme's colours as hex, for emails. Mail apps understand neither the app's CSS
// variables nor the oklch() colours in src/routes/layout.css, so emails cannot use the tokens.
// These are the same colours, converted; change them when the tokens change.

export const palette = {
	/** --background */
	page: '#fafcfe',
	/** --card */
	card: '#ffffff',
	/** --border */
	border: '#dae3e9',
	/** --foreground */
	text: '#0d1926',
	/** --muted-foreground */
	muted: '#515f6e',
	/** --primary */
	primary: '#005d89',
	/** --primary-foreground */
	onPrimary: '#f7fbfd'
} as const;

/** The app's typeface first, then fonts every mail app has. */
export const fontStack =
	"'Inter Variable', Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
