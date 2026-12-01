import type { SupabaseClient } from '@supabase/supabase-js';
import { fetch as expoFetch } from 'expo/fetch';

import { toAppError } from '../lib/errors';
import { makeUsername, splitName } from '../lib/profileNames';
import { supabase } from '../lib/supabase';
import type { AuthUser, Profile, Sender } from '../models/profile';

const BUCKET = 'pictures';
const DUPLICATE_KEY = '23505';
const USERNAME_ATTEMPTS = 3;

/** Downloads a file; the part of `fetch` this repository uses. */
export type Download = (url: string) => Promise<{
  ok: boolean;
  arrayBuffer(): Promise<ArrayBuffer>;
  headers: { get(name: string): string | null };
}>;

const displayName = (row: { fornavn: string; efternavn: string }) =>
  `${row.fornavn} ${row.efternavn}`.trim() || 'User';

/** Users and their profile pictures. Existing rows are never overwritten. */
export function createProfileRepository(client: SupabaseClient, download: Download) {
  const pictureUrl = (path: string) => client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

  async function findOwn(id: string): Promise<Profile | null> {
    const { data, error } = await client
      .from('users')
      .select('fornavn, efternavn, is_banned')
      .eq('id', id)
      .maybeSingle();
    if (error) throw toAppError(error, 'Could not load your profile.');
    return data ? { id, name: displayName(data), isBanned: data.is_banned === true } : null;
  }

  async function create(user: AuthUser): Promise<Profile> {
    const names = splitName(user.fullName, user.email);
    for (let attempt = 1; ; attempt += 1) {
      const username = makeUsername(`${names.fornavn}${names.efternavn}`);
      const { error } = await client.from('users').insert({ id: user.id, ...names, username });
      if (!error) return { id: user.id, name: displayName(names), isBanned: false };

      if (error.code === DUPLICATE_KEY) {
        // Either the username is taken or the profile was just created elsewhere.
        const existing = await findOwn(user.id);
        if (existing) return existing;
        if (attempt < USERNAME_ATTEMPTS) continue;
      }
      throw toAppError(error, 'Could not create your profile.');
    }
  }

  async function profilePictureType(): Promise<number | null> {
    const { data, error } = await client
      .from('picture_types')
      .select('id')
      .eq('type', 'profile_picture')
      .maybeSingle();
    if (error) throw toAppError(error, 'Could not load pictures.');
    return data?.id ?? null;
  }

  // A missing avatar is harmless (initials are shown), so failures are ignored.
  async function addPictureIfMissing(userId: string, sourceUrl: string): Promise<void> {
    try {
      const typeId = await profilePictureType();
      if (typeId === null) return;

      const existing = await client
        .from('pictures')
        .select('id')
        .eq('user_id', userId)
        .eq('picture_type_id', typeId)
        .limit(1);
      if (existing.error || existing.data.length > 0) return;

      const response = await download(sourceUrl);
      if (!response.ok) return;
      const contentType = response.headers.get('content-type') ?? 'image/jpeg';
      const extension = contentType.includes('png') ? 'png' : 'jpg';
      const path = `${userId}/profile-${Date.now()}.${extension}`;

      const upload = await client.storage
        .from(BUCKET)
        .upload(path, await response.arrayBuffer(), { contentType });
      if (upload.error) return;
      await client
        .from('pictures')
        .insert({ user_id: userId, picture_type_id: typeId, storage_path: path });
    } catch {
      // See above.
    }
  }

  return {
    /** The user's profile, created from the provider's details at first login. */
    async ensureProfile(user: AuthUser): Promise<Profile> {
      const profile = (await findOwn(user.id)) ?? (await create(user));
      if (!profile.isBanned && user.pictureUrl) {
        await addPictureIfMissing(user.id, user.pictureUrl);
      }
      return profile;
    },

    /** Names and avatars for the people who wrote messages. */
    async fetchSenders(ids: string[]): Promise<Map<string, Sender>> {
      if (ids.length === 0) return new Map();

      const typeId = await profilePictureType();
      const [users, pictures] = await Promise.all([
        client.from('users').select('id, fornavn, efternavn').in('id', ids),
        client
          .from('pictures')
          .select('user_id, storage_path')
          .in('user_id', ids)
          .eq('picture_type_id', typeId)
          .order('created_at', { ascending: false }),
      ]);
      const error = users.error ?? pictures.error;
      if (error) throw toAppError(error, 'Could not load names.');

      const avatars = new Map<string, string>();
      for (const picture of pictures.data ?? []) {
        if (!avatars.has(picture.user_id)) {
          avatars.set(picture.user_id, pictureUrl(picture.storage_path));
        }
      }
      return new Map(
        (users.data ?? []).map((user) => [
          user.id,
          { id: user.id, name: displayName(user), avatarUrl: avatars.get(user.id) ?? null },
        ]),
      );
    },
  };
}

/** The profile repository of the app. */
export const profileRepository = createProfileRepository(supabase, expoFetch);
