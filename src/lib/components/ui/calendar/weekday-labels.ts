/**
 * The weekday names above a calendar's columns, cut to two letters where that still tells the
 * days apart. In some languages it does not: in Arabic, every name starts with the same two.
 */
export function weekdayLabels(weekdays: string[]): string[] {
	const short = weekdays.map((weekday) => weekday.slice(0, 2));
	return new Set(short).size === weekdays.length ? short : weekdays;
}
