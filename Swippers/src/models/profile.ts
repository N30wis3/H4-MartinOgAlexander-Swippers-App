/** The signed-in user's own profile. */
export type Profile = { id: string; name: string; isBanned: boolean };

/** What is shown next to a message. */
export type Sender = { id: string; name: string; avatarUrl: string | null };

/** What the login provider tells us about a user. */
export type AuthUser = { id: string; email?: string; fullName?: string; pictureUrl?: string };
