// Real iPhone push needs a paid Apple account. For local use, Apple's simctl
// tool delivers the same kind of notification to the booted Simulator.
import { execFile } from 'node:child_process';

import app from '../../../app.json';
import type { PushSender } from '../notify';

type Run = (file: string, args: string[], input: string) => Promise<void>;

// No shell is involved, so message text cannot run commands.
const runWithInput: Run = (file, args, input) =>
  new Promise((resolve, reject) => {
    const child = execFile(file, args, { timeout: 10_000 }, (error) =>
      error ? reject(error) : resolve(),
    );
    child.stdin?.end(input);
  });

/** Pushes to the booted iPhone Simulator. */
export function createIosSimulatorSender(run: Run = runWithInput): PushSender {
  return async (_device, notification, roomId) => {
    const payload = { aps: { alert: notification, sound: 'default' }, body: { roomId } };
    await run(
      'xcrun',
      ['simctl', 'push', 'booted', app.expo.ios.bundleIdentifier, '-'],
      JSON.stringify(payload),
    );
    return 'sent';
  };
}
