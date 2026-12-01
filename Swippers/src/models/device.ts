/**
 * Where a notification is delivered. The iPhone Simulator needs no token,
 * because the local server pushes to whichever Simulator is booted.
 */
export type Device = { platform: 'android'; token: string } | { platform: 'ios-simulator' };
