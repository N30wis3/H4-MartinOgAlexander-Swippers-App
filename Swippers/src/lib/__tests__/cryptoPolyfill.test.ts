import { installCrypto } from '../cryptoPolyfill';

jest.mock('expo-crypto', () => ({
  getRandomValues: jest.fn((values) => values),
  digest: jest.fn(async () => new ArrayBuffer(32)),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));

test('adds the crypto functions the login needs when they are missing', async () => {
  const target: { crypto?: Crypto } = {};
  installCrypto(target);

  const values = new Uint8Array(4);
  expect(target.crypto!.getRandomValues(values)).toBe(values);
  await expect(target.crypto!.subtle.digest('SHA-256', values)).resolves.toHaveProperty('byteLength', 32);
});

test('keeps crypto functions that already exist', () => {
  const getRandomValues = jest.fn();
  const target = { crypto: { getRandomValues } as unknown as Crypto };
  installCrypto(target);
  expect(target.crypto.getRandomValues).toBe(getRandomValues);
});
