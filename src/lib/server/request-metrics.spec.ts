import type { MeterProvider } from '@opentelemetry/sdk-metrics';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { instruments, startMetrics, stopMetrics } from './metrics.ts';
import { TestMetricReader } from './metrics-testing.ts';
import { recordRequest } from './request-metrics.ts';

let reader: TestMetricReader;
let provider: MeterProvider;

beforeEach(() => {
	reader = new TestMetricReader();
	provider = startMetrics('test', reader);
});
afterEach(() => stopMetrics(provider));

const durations = () => reader.points('http.server.request.duration');

describe('a request', () => {
	test('is measured by method, route, remote function and status', async () => {
		recordRequest({
			method: 'POST',
			route: '/(app)/notes',
			remote: '7w6lji/addNote',
			status: 200,
			seconds: 0.042
		});
		recordRequest({ method: 'GET', route: '/(app)/notes', status: 200, seconds: 0.01 });

		expect(await durations()).toEqual([
			{
				attributes: {
					'http.request.method': 'POST',
					'http.route': '/(app)/notes',
					'app.remote_function': '7w6lji/addNote',
					'http.response.status_code': 200
				},
				value: expect.objectContaining({ count: 1, sum: 0.042 }) as unknown
			},
			{
				attributes: {
					'http.request.method': 'GET',
					'http.route': '/(app)/notes',
					'http.response.status_code': 200
				},
				value: expect.objectContaining({ count: 1 }) as unknown
			}
		]);
	});

	test('keeps what a caller can invent out of the attributes', async () => {
		// Any method, any address that matches no route, any name of a remote function.
		recordRequest({ method: 'BREW', route: null, status: 405, seconds: 0.001 });
		recordRequest({
			method: 'POST',
			route: '/(app)/notes',
			remote: 'made/up',
			status: 404,
			seconds: 0.001
		});

		expect((await durations()).map((point) => point.attributes)).toEqual([
			{ 'http.request.method': '_OTHER', 'http.response.status_code': 405 },
			{
				'http.request.method': 'POST',
				'http.route': '/(app)/notes',
				'http.response.status_code': 404
			}
		]);
	});
});

describe('instruments', () => {
	test('measure nothing before metrics start, and follow the provider after', async () => {
		const counter = instruments('test', (meter) => meter.createCounter('test.count'));
		await stopMetrics(provider);
		counter().add(1);

		reader = new TestMetricReader();
		provider = startMetrics('test', reader);
		counter().add(2);

		expect(await reader.points('test.count')).toEqual([{ attributes: {}, value: 2 }]);
	});
});
