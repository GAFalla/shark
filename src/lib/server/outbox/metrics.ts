import { metrics, type BatchObservableCallback } from '@opentelemetry/api';
import { durationBuckets, instruments } from '#lib/server/metrics.ts';

// What the outbox reports to the metrics (see src/lib/server/metrics.ts): each delivery, and how
// far behind it is. The second is the one to alert on: a worker that has stopped, or a handler
// that keeps failing, shows as work waiting longer and longer.
//
// Handler names and event types come from src/lib/server/event-handlers.ts, so they are a short
// list. Event ids and payloads stay out: they are in the logs and traces.

/** How a delivery went: its handler worked, failed and will be tried again, or the outbox gave up. */
export type DeliveryOutcome = 'done' | 'retry' | 'dead';

/** What is waiting, from `queueState` in worker.ts. */
export type QueueState = {
	/** Deliveries due to run now. */
	due: number;
	/** How long the oldest waiting work has been due, in seconds; 0 when nothing is. */
	lagSeconds: number;
};

const outbox = instruments('shark.outbox', (meter) => ({
	deliveries: meter.createCounter('app.outbox.deliveries', {
		unit: '{delivery}',
		description: 'Deliveries the outbox ran, by handler and outcome: done, retry or dead.'
	}),
	duration: meter.createHistogram('app.outbox.delivery.duration', {
		unit: 's',
		description: 'How long a handler took, whether it worked or not.',
		advice: { explicitBucketBoundaries: durationBuckets }
	})
}));

export function recordDelivery(delivery: {
	handler: string;
	eventType: string;
	outcome: DeliveryOutcome;
	seconds: number;
}) {
	const attributes = {
		'app.outbox.handler': delivery.handler,
		'app.outbox.event_type': delivery.eventType
	};
	outbox().deliveries.add(1, { ...attributes, 'app.outbox.outcome': delivery.outcome });
	outbox().duration.record(delivery.seconds, attributes);
}

/**
 * Reports what is waiting each time the metrics are collected, by calling `read`: a query, so
 * once a minute rather than on every round. Every server reports the same queue, so a dashboard
 * takes the largest. Returns a function that stops it.
 */
export function observeQueue(read: () => Promise<QueueState>) {
	const meter = metrics.getMeter('shark.outbox');
	const due = meter.createObservableGauge('app.outbox.due', {
		unit: '{delivery}',
		description: 'Deliveries due to run now. Retries waiting for their time do not count.'
	});
	const lag = meter.createObservableGauge('app.outbox.lag', {
		unit: 's',
		description:
			'How long the oldest waiting work has been due: an event not yet handed to its handlers, or a delivery due to run.'
	});
	const observe: BatchObservableCallback = async (result) => {
		const state = await read();
		result.observe(due, state.due);
		result.observe(lag, state.lagSeconds);
	};
	meter.addBatchObservableCallback(observe, [due, lag]);
	return () => meter.removeBatchObservableCallback(observe, [due, lag]);
}
