import { resourceFromAttributes } from '@opentelemetry/resources';
import { newUuid } from '#lib/server/uuid.ts';

/** This server process, among the others running the same app. Made once, when it starts. */
const instanceId = newUuid();

/**
 * Who sent a span or a measurement: the app, by `serviceName`, and which of its servers. The
 * instance keeps each server's counts apart, so two servers' totals are added up rather than
 * taken for one server's that keeps jumping back and forth.
 */
export function serviceResource(serviceName: string) {
	return resourceFromAttributes({
		'service.name': serviceName,
		'service.instance.id': instanceId
	});
}
