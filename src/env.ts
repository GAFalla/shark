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
			'Optional: where to send traces and metrics, an OpenTelemetry collector speaking OTLP over HTTP, such as `http://localhost:4318`. They go to `/v1/traces` and `/v1/metrics` under it. Unset, both are off unless the setting for one of them below is set. See src/lib/server/tracing.ts and src/lib/server/metrics.ts.',
		schema: (value) => value || undefined
	},
	OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: {
		description:
			'Optional: the full address to send traces to, if not under OTEL_EXPORTER_OTLP_ENDPOINT, such as `http://localhost:4318/v1/traces` for the Jaeger in compose.yaml.',
		schema: (value) => value || undefined
	},
	OTEL_EXPORTER_OTLP_METRICS_ENDPOINT: {
		description:
			'Optional: the full address to send metrics to, if not under OTEL_EXPORTER_OTLP_ENDPOINT, such as `http://localhost:9090/api/v1/otlp/v1/metrics` for the Prometheus in compose.yaml.',
		schema: (value) => value || undefined
	},
	OTEL_EXPORTER_OTLP_HEADERS: {
		description:
			'Optional: headers the collector needs, such as an API key, as `name=value,name2=value2`.',
		schema: (value) => value || undefined
	},
	OTEL_SERVICE_NAME: {
		description: 'Optional: the name traces and metrics are filed under. Defaults to `shark`.',
		schema: (value) => value || 'shark'
	},
	OTEL_METRIC_EXPORT_INTERVAL: {
		description:
			'Optional: how often to send metrics, in milliseconds. Defaults to 60000, a minute.',
		schema: v.optional(v.pipe(v.string(), v.toNumber(), v.integer(), v.minValue(1000)), '60000')
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign tokens. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).'
	}
});
