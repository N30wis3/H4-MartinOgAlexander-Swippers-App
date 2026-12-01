import { makeUsername, splitName } from '../profileNames';

test('a full name is split into first and last name', () => {
  expect(splitName('Ada B Lovelace', 'a@x.test')).toEqual({ fornavn: 'Ada', efternavn: 'B Lovelace' });
});

test('without a name the email local part is used, then "User"', () => {
  expect(splitName(undefined, 'ada@x.test')).toEqual({ fornavn: 'ada', efternavn: '' });
  expect(splitName('  ', undefined)).toEqual({ fornavn: 'User', efternavn: '' });
});

test('usernames keep letters and digits and get a random suffix', () => {
  expect(makeUsername('Æ Ø!', () => 0)).toMatch(/^user_[a-z0-9]{6}$/);
  expect(makeUsername('Ada Lovelace the Countess', () => 0.99)).toMatch(/^adalovelacetheco_[a-z0-9]{6}$/);
});
