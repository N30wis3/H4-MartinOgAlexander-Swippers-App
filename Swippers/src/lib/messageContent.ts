// The database has only a text column, so a photo is stored as a marked
// storage path. The local server imports this file too: keep it free of
// React Native and "@/" imports.
import type { MessageContent } from '../models/message';

const PHOTO_MARKER = '[photo]:';
const FILE_NAME = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9]+)+$/;

/**
 * Reads stored message text. It counts as a photo only when the path is a file
 * in the sender's own chat folder, so nobody can point at other files or sites.
 */
export function parseContent(raw: string, senderId: string): MessageContent {
  if (raw.startsWith(PHOTO_MARKER)) {
    const path = raw.slice(PHOTO_MARKER.length);
    const folder = `${senderId}/chat/`;
    if (path.startsWith(folder) && FILE_NAME.test(path.slice(folder.length))) {
      return { kind: 'photo', path };
    }
  }
  return { kind: 'text', text: raw };
}

/** The text stored in the database for this content. */
export function serializeContent(content: MessageContent): string {
  return content.kind === 'photo' ? `${PHOTO_MARKER}${content.path}` : content.text;
}
