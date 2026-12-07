import { defineEnvVars } from '@sveltejs/kit/env';
import * as v from 'valibot';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'The database connection string.' },
	ORIGIN: {
		description: 'The app origin (base URL), e.g. `http://localhost:5173`.'
	},
	SMTP_URL: {
		description:
			'Where to send email, as an SMTP URL: `smtp://user:password@host:587`. Locally `smtp://localhost:1025`, the mail catcher from compose.yaml.'
	},
	EMAIL_FROM: {
		description: "The sender of the app's emails, e.g. `shark <no-reply@example.com>`."
	},
	LOG_LEVEL: {
		description:
			'How much the server logs: `error`, `warn`, `info` (the default), `debug` or `silent`. See src/lib/server/log.ts.',
		schema: v.optional(v.picklist(['error', 'warn', 'info', 'debug', 'silent']), 'info')
	},
	OTEL_EXPORTER_OTLP_ENDPOINT: {
		description:
			'Optional: where to send traces, an OpenTelemetry collector speaking OTLP over HTTP, such as `http://localhost:4318` for the Jaeger in compose.yaml. Unset, tracing is off. See src/lib/server/tracing.ts.',
		schema: (value) => value || undefined
	},
	OTEL_EXPORTER_OTLP_HEADERS: {
		description:
			'Optional: headers the collector needs, such as an API key, as `name=value,name2=value2`.',
		schema: (value) => value || undefined
	},
	OTEL_SERVICE_NAME: {
		description: 'Optional: the name traces are filed under. Defaults to `shark`.',
		schema: (value) => value || 'shark'
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign tokens. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).'
	}
});
