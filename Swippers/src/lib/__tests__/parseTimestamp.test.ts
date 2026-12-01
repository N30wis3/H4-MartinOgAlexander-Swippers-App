import { parseTimestamp } from '../parseTimestamp';

test('database timestamps with any fraction length are read', () => {
  const base = Date.UTC(2026, 11, 1, 9, 0, 0);
  expect(parseTimestamp('2026-12-01T09:00:00+00:00').getTime()).toBe(base);
  expect(parseTimestamp('2026-12-01T09:00:00.5+00:00').getTime()).toBe(base + 500);
  expect(parseTimestamp('2026-12-01T09:00:00.123456+00:00').getTime()).toBe(base + 123);
});
