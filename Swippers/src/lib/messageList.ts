import type { Message } from '../models/message';

/** Messages loaded per page. */
export const PAGE_SIZE = 25;

/**
 * Sort order for a chat: newest first, then by id. Timestamps come from one
 * database in one format, so comparing the strings keeps microsecond precision.
 */
export function compareNewestFirst(a: Message, b: Message): number {
  if (a.sentAt !== b.sentAt) return a.sentAt < b.sentAt ? 1 : -1;
  if (a.id !== b.id) return a.id < b.id ? 1 : -1;
  return 0;
}

/** Combines two lists without duplicates, newest first. */
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map<string, Message>();
  for (const message of [...current, ...incoming]) byId.set(message.id, message);
  return [...byId.values()].sort(compareNewestFirst);
}
