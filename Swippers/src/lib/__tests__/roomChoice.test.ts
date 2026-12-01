import type { Device } from '../../models/device';
import { AppError } from '../errors';
import { applyChoice, releaseDevice, syncDevice } from '../roomChoice';

const device: Device = { platform: 'android', token: 't' };

function setup(overrides: Record<string, unknown> = {}) {
  const order: string[] = [];
  const log = (name: string) => jest.fn(async () => void order.push(name));
  const deps = {
    registerDevice: jest.fn(async (): Promise<Device | 'denied' | 'unsupported'> => device),
    saveOnServer: log('server'),
    saveChoice: log('choice'),
    saveDevice: log('device'),
    ...overrides,
  };
  return { deps, order };
}

test('enabling saves on the server first, then on the phone', async () => {
  const { deps, order } = setup();

  await expect(applyChoice('u1', 'room', true, deps)).resolves.toBe('saved');

  expect(deps.saveOnServer).toHaveBeenCalledWith('room', true, device);
  expect(deps.saveDevice).toHaveBeenCalledWith(device);
  expect(deps.saveChoice).toHaveBeenCalledWith('u1', 'room', true);
  expect(order).toEqual(['server', 'device', 'choice']);
});

test('saying no needs no permission', async () => {
  const { deps } = setup();

  await expect(applyChoice('u1', 'room', false, deps)).resolves.toBe('saved');

  expect(deps.registerDevice).not.toHaveBeenCalled();
  expect(deps.saveOnServer).toHaveBeenCalledWith('room', false, undefined);
  expect(deps.saveChoice).toHaveBeenCalledWith('u1', 'room', false);
});

test('a server failure leaves no choice on the phone, so it is asked again', async () => {
  const { deps } = setup({
    saveOnServer: jest.fn(async () => {
      throw new AppError('server-unreachable', 'Start the local server on your Mac, then try again.');
    }),
  });

  await expect(applyChoice('u1', 'room', true, deps)).rejects.toMatchObject({ code: 'server-unreachable' });
  expect(deps.saveChoice).not.toHaveBeenCalled();
});

test.each(['denied', 'unsupported'] as const)('%s saves nothing', async (result) => {
  const { deps } = setup({ registerDevice: jest.fn(async () => result) });

  await expect(applyChoice('u1', 'room', true, deps)).resolves.toBe(result);
  expect(deps.saveOnServer).not.toHaveBeenCalled();
  expect(deps.saveChoice).not.toHaveBeenCalled();
});

function syncDeps(stored: Device | null, current: Device | null = null) {
  return {
    lastDevice: jest.fn(async () => stored),
    currentDevice: jest.fn(async () => current),
    saveDevice: jest.fn(async () => {}),
    setDevice: jest.fn(async () => {}),
  };
}

test('after sign-in a phone that was registered before is moved to this user', async () => {
  const deps = syncDeps(device);
  await syncDevice(deps);
  expect(deps.setDevice).toHaveBeenCalledWith(device);
});

test('a renewed token replaces the old one', async () => {
  const renewed: Device = { platform: 'android', token: 'new' };
  const deps = syncDeps(device, renewed);
  await syncDevice(deps);
  expect(deps.saveDevice).toHaveBeenCalledWith(renewed);
  expect(deps.setDevice).toHaveBeenCalledWith(renewed);
});

test('a phone that never registered sends nothing', async () => {
  const deps = syncDeps(null, device);
  await syncDevice(deps);
  expect(deps.setDevice).not.toHaveBeenCalled();
  expect(deps.currentDevice).not.toHaveBeenCalled();
});

test('sync and release never fail, even without the server', async () => {
  const fail = jest.fn(async () => {
    throw new Error('offline');
  });
  await expect(syncDevice({ ...syncDeps(device), setDevice: fail })).resolves.toBeUndefined();
  await expect(releaseDevice({ lastDevice: async () => device, removeDevice: fail })).resolves.toBeUndefined();
});

test('signing out releases this phone', async () => {
  const removeDevice = jest.fn(async () => {});
  await releaseDevice({ lastDevice: async () => device, removeDevice });
  expect(removeDevice).toHaveBeenCalledWith(device);
});
