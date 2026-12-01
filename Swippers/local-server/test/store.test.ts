import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createStore } from '../src/store';

const newFile = () => join(mkdtempSync(join(tmpdir(), 'store-')), 'data', 'subscriptions.json');
const phone = { platform: 'android', token: 'token-1' } as const;
const simulator = { platform: 'ios-simulator' } as const;

test('a device belongs only to the user who registered it last', () => {
  const store = createStore(newFile());
  for (const device of [phone, simulator]) {
    store.setDevice('a', device);
    store.setDevice('b', device);
  }
  store.setChoice('a', 'room', true);
  store.setChoice('b', 'room', true);

  assert.deepEqual(store.devicesFor('room', 'nobody'), [
    { userId: 'b', device: phone },
    { userId: 'b', device: simulator },
  ]);
});

test('only others who chose notifications are returned', () => {
  const store = createStore(newFile());
  store.setDevice('sender', simulator);
  store.setDevice('yes', phone);
  store.setDevice('no', { platform: 'android', token: 'token-2' });
  store.setChoice('sender', 'room', true);
  store.setChoice('yes', 'room', true);
  store.setChoice('no', 'room', false);

  assert.deepEqual(store.devicesFor('room', 'sender'), [{ userId: 'yes', device: phone }]);
  assert.deepEqual(store.devicesFor('other-room', 'sender'), []);
});

test('registering twice does not duplicate and removing only affects that user', () => {
  const store = createStore(newFile());
  store.setDevice('a', phone);
  store.setDevice('a', phone);
  store.setChoice('a', 'room', true);

  store.removeDevice('b', phone);
  assert.equal(store.devicesFor('room', 'x').length, 1);

  store.removeDevice('a', phone);
  assert.equal(store.devicesFor('room', 'x').length, 0);
});

test('choices survive a restart', () => {
  const file = newFile();
  const store = createStore(file);
  store.setDevice('a', phone);
  store.setChoice('a', 'room', true);

  assert.deepEqual(createStore(file).devicesFor('room', 'x'), [{ userId: 'a', device: phone }]);
});

for (const [name, content] of [
  ['broken JSON', '{nope'],
  ['the wrong shape', '[1,2]'],
]) {
  test(`a file with ${name} is set aside and the store starts empty`, () => {
    const file = newFile();
    createStore(file).setChoice('a', 'room', true);
    writeFileSync(file, content);

    const store = createStore(file);

    assert.deepEqual(store.devicesFor('room', 'x'), []);
    assert.ok(existsSync(`${file}.bad`));
  });
}
