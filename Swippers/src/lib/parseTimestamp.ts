/**
 * Reads a database timestamp. The fraction is cut or padded to three digits,
 * because not every JavaScript engine accepts microseconds.
 */
export function parseTimestamp(iso: string): Date {
  return new Date(iso.replace(/\.(\d+)/, (_, digits: string) => `.${`${digits}00`.slice(0, 3)}`));
}
