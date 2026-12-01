import { parseTimestamp } from './parseTimestamp';

const pad = (value: number) => String(value).padStart(2, '0');

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** "Today 09:12", "Yesterday 09:12" or "29/11/2026 09:12", in local time. */
export function formatTimestamp(iso: string, now: Date): string {
  const date = parseTimestamp(iso);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  if (sameDay(date, now)) return `Today ${time}`;
  if (sameDay(date, yesterday)) return `Yesterday ${time}`;
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${time}`;
}
