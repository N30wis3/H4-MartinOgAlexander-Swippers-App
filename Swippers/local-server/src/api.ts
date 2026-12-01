// The small web API the app talks to.
import type { IncomingMessage, ServerResponse } from 'node:http';

import type { Device } from '../../src/models/device';
import type { Db } from './db';
import { joinRooms, ROOM_IDS } from './rooms';
import type { Store } from './store';

const BODY_LIMIT = 10_000;
const ROOM_PATH = /^\/rooms\/([^/]+)\/notifications$/;

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  // The whole body is read even when too large, so the reply can still be sent.
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= BODY_LIMIT) chunks.push(chunk);
  }
  if (size > BODY_LIMIT) throw new HttpError(400, 'The request is too large.');

  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (typeof body === 'object' && body !== null) return body;
  } catch {
    // Handled below.
  }
  throw new HttpError(400, 'The request is not valid JSON.');
}

function toDevice(value: unknown): Device {
  const device = value as { platform?: unknown; token?: unknown } | undefined;
  if (device?.platform === 'ios-simulator') return { platform: 'ios-simulator' };
  const token = device?.token;
  if (device?.platform === 'android' && typeof token === 'string' && token && token.length <= 4096) {
    return { platform: 'android', token };
  }
  throw new HttpError(400, 'Unknown device.');
}

/** Handles the requests of the app. Every route acts for the signed-in user only. */
export function createApi({ db, store }: { db: Db; store: Store }) {
  async function signedInUser(request: IncomingMessage): Promise<string> {
    const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const userId = token ? await db.verifyToken(token) : null;
    if (!userId) throw new HttpError(401, 'Sign in again.');
    return userId;
  }

  async function allowedUser(request: IncomingMessage): Promise<string> {
    const userId = await signedInUser(request);
    const user = await db.findUser(userId);
    if (!user) throw new HttpError(409, 'Your profile does not exist yet.');
    if (user.isBanned) throw new HttpError(403, 'This account is banned.');
    return userId;
  }

  async function handle(request: IncomingMessage): Promise<{ status: number; body?: unknown }> {
    const route = `${request.method} ${request.url}`;
    const roomId = request.method === 'PUT' ? request.url?.match(ROOM_PATH)?.[1] : undefined;

    if (route === 'POST /join') {
      await joinRooms(db, await allowedUser(request));
      return { status: 200, body: { joined: ROOM_IDS } };
    }
    if (route === 'PUT /device') {
      const userId = await allowedUser(request);
      store.setDevice(userId, toDevice((await readBody(request)).device));
      return { status: 204 };
    }
    // Signing out must work even for a banned account.
    if (route === 'DELETE /device') {
      const userId = await signedInUser(request);
      store.removeDevice(userId, toDevice((await readBody(request)).device));
      return { status: 204 };
    }
    if (roomId && ROOM_IDS.includes(roomId)) {
      const userId = await allowedUser(request);
      const body = await readBody(request);
      if (typeof body.enabled !== 'boolean') throw new HttpError(400, '"enabled" must be true or false.');
      // Saying no needs no device; saying yes does.
      if (body.enabled || body.device !== undefined) store.setDevice(userId, toDevice(body.device));
      store.setChoice(userId, roomId, body.enabled);
      return { status: 204 };
    }
    throw new HttpError(404, 'Not found.');
  }

  return async function api(request: IncomingMessage, response: ServerResponse): Promise<void> {
    let result: { status: number; body?: unknown };
    try {
      result = await handle(request);
    } catch (error) {
      if (!(error instanceof HttpError)) console.error('Request failed:', error);
      result =
        error instanceof HttpError
          ? { status: error.status, body: { error: error.message } }
          : { status: 500, body: { error: 'Something went wrong on the local server.' } };
    }
    response.writeHead(result.status, result.body ? { 'content-type': 'application/json' } : {});
    response.end(result.body ? JSON.stringify(result.body) : undefined);
  };
}
