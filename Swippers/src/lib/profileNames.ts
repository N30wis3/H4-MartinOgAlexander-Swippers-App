// New social login users need the name fields the database requires.
const SUFFIX_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** First and last name from the provider's full name, else the email, else "User". */
export function splitName(
  fullName: string | undefined,
  email: string | undefined,
): { fornavn: string; efternavn: string } {
  const [first, ...rest] = (fullName ?? '').trim().split(/\s+/);
  if (first) return { fornavn: first, efternavn: rest.join(' ') };
  return { fornavn: email?.split('@')[0] || 'User', efternavn: '' };
}

/** A username from the name plus six random characters. */
export function makeUsername(name: string, random: () => number = Math.random): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'user';
  const suffix = Array.from({ length: 6 }, () =>
    SUFFIX_ALPHABET.charAt(Math.floor(random() * SUFFIX_ALPHABET.length)),
  ).join('');
  return `${base}_${suffix}`;
}
