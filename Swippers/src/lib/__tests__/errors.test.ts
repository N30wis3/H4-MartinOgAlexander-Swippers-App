import { AppError, toAppError } from '../errors';

test('a failed connection is a network error', () => {
  expect(toAppError(new TypeError('Network request failed'), 'x').code).toBe('network');
  expect(toAppError({ message: 'TypeError: Network request failed' }, 'x').code).toBe('network');
});

test('other failures are database errors with a readable message', () => {
  const error = toAppError({ message: 'permission denied' }, 'Could not load messages.');
  expect(error.code).toBe('database');
  expect(error.message).toBe('Could not load messages.');
});

test('an AppError is passed through', () => {
  const original = new AppError('permission', 'no');
  expect(toAppError(original, 'x')).toBe(original);
});
