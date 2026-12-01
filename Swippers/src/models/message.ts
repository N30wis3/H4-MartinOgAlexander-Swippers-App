/** What a message carries: plain text, or a photo stored under `path`. */
export type MessageContent = { kind: 'text'; text: string } | { kind: 'photo'; path: string };

/** A chat message. `sentAt` is the database timestamp, set by the database. */
export type Message = {
  id: string;
  roomId: string;
  senderId: string;
  sentAt: string;
  content: MessageContent;
};
