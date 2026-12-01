// Supabase needs these to protect the login exchange (PKCE); React Native
// does not provide them. Import this file before creating the client.
import * as Crypto from 'expo-crypto';

/** Adds the missing parts of `crypto` to `target`, keeping existing ones. */
export function installCrypto(target: { crypto?: Crypto }): void {
  const crypto = (target.crypto ?? {}) as unknown as Record<string, unknown>;
  crypto.getRandomValues ??= Crypto.getRandomValues;
  crypto.subtle ??= {
    digest: (_algorithm: string, data: BufferSource) =>
      Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data),
  };
  target.crypto ??= crypto as unknown as Crypto;
}

installCrypto(globalThis);
