import { formatTimestamp } from '../formatTime';

// Built from local time so the expectations hold in every time zone.
const iso = (...parts: [number, number, number, number, number]) => new Date(...parts).toISOString();
const now = new Date(2026, 11, 1, 15, 0);

test('today, yesterday and older dates', () => {
  expect(formatTimestamp(iso(2026, 11, 1, 9, 12), now)).toBe('Today 09:12');
  expect(formatTimestamp(iso(2026, 10, 30, 9, 12), now)).toBe('Yesterday 09:12');
  expect(formatTimestamp(iso(2026, 10, 29, 9, 12), now)).toBe('29/11/2026 09:12');
});
