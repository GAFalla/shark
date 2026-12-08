import { MetricReader } from '@opentelemetry/sdk-metrics';

/**
 * Collects measurements when a test asks, rather than sending them anywhere:
 * `startMetrics('test', reader)`, then `await reader.points('app.outbox.deliveries')`.
 */
export class TestMetricReader extends MetricReader {
	protected onShutdown() {
		return Promise.resolve();
	}

	protected onForceFlush() {
		return Promise.resolve();
	}

	/**
	 * Each series of the metric named `name` so far: its attributes and value. A counter's value
	 * is its total; a histogram's is its count, sum and buckets.
	 */
	async points(name: string) {
		const { resourceMetrics, errors } = await this.collect();
		if (errors.length) throw new AggregateError(errors, 'Collecting the metrics failed');
		const metric = resourceMetrics.scopeMetrics
			.flatMap((scope) => scope.metrics)
			.find((each) => each.descriptor.name === name);
		return (metric?.dataPoints ?? []).map(({ attributes, value }) => ({ attributes, value }));
	}
}
