# Swippers chat app: design

Status: **approved**. Date: 2026-12-01. Branch: `chat-app` (from `concept2-branch`).

## Intent

Rebuild the original app in `Swippers/` as a simple mobile chat app for the
App programmering III assignment (`CrossPlatformApp.pdf`, 15 working days), presented to an
instructor. Users log in with Google or Facebook and chat in predefined rooms.
It only has to run locally from the developer's Mac. Nothing is published.

The Supabase database is shared with another project, so the app works around it as it is.

## Goals

Every acceptance test in the assignment works:

| Task | Behaviour |
|---|---|
| Splash and login | Splash screen, then Google and Facebook icon buttons. Success opens the room list. A failure shows a native dialog. Cancelling the browser is not a failure. |
| Room list | Each room shows name, short description and a right chevron. Sorted by newest message at load time (no live re-sorting). Manual refresh. Tap opens the room. |
| Messages | Newest 25 load on open, scrolling up loads older ones, new ones appear automatically. Input field with Send button and keyboard send. Each message shows sender avatar, name, text, date and time. |
| Push | The first time a user sends in a room, ask whether to notify them for that room. Opted-in users get a notification for others' messages. Tapping it opens that room (deep link). |
| Images | Send a photo from camera or gallery. It appears in the same flow as text. |

Quality requirements from the assignment: clear structure, readable and documented code, a
named architecture, separation of concerns (models, repositories), error handling, small
commits, good use of TypeScript and React Native. The app remembers the login and the
notification choices between runs.

## Non-goals

- Publishing, app stores, paid developer accounts, cloud build services.
- Friends, private chats, user-created rooms, reactions, typing or read indicators.
- Swiping, martial arts onboarding, fights, leaderboard, email and password login.
- Web as a target.

## Anti-goals (would count as failure)

- Any change to the database's tables, columns, security rules, functions or storage buckets.
- Touching rows that belong to the other project, or opening its private chats to anyone.
- A copy of Discord's or Snapchat's look that ignores Apple's and Google's guidelines.
- Secret keys in the app or in git.

## Constraints

- Expo SDK 57, React Native, TypeScript, Expo Router. Read the v57 docs before coding (`AGENTS.md`).
- Existing Supabase project. Google and Facebook providers are already enabled.
- Android Studio, its SDK, Java and CocoaPods (needed for iPhone builds) are not installed on this Mac yet.

### What the database allows today (read on 2026-12-01, not yet tested with the app)

| Fact | Consequence |
|---|---|
| `messages` can be read and sent only by members of the room (`chatroom_user`). | Users must be members of the chat rooms. |
| Users cannot create rooms or add themselves to one. | The local server adds them with the secret key. |
| `chatrooms` has only `id` and `created_at`. Its read rule compares the wrong columns, so the app cannot read rooms. | Room ids, names and descriptions live in the code. The app never reads `chatrooms`. |
| `messages` has only a required text column besides room, sender and time. | Photos are stored as a marked storage path in the text. |
| Live updates are not enabled for any table. | The app and server check for new messages every few seconds. |
| Users can create and update their own `users` row. `username`, `fornavn`, `efternavn` are required. | The app creates profiles at first login. |
| Signed-in users can read `users` and `pictures`. A public `pictures` bucket allows uploads to your own folder. | Names, avatars and chat photos work. |
| There are no tables for notification choices or device tokens. | The local server keeps them in a file. |

## Approaches

### Push delivery

1. **Expo push service.** Same sending code for both platforms, but needs an Expo account with
   keys uploaded, and real iPhone delivery needs a paid Apple account.
2. **Firebase on both platforms.** No middleman, but more native setup, and iPhone still needs
   the paid account.
3. **Local server (chosen).** Sends to Android through Firebase (real push, free) and to the
   iPhone Simulator through Apple's `simctl push` tool (simulated delivery).

Chosen because the app only has to run locally. Approving this document approves it.

### Getting users into rooms

1. **One new security rule.** Cleanest, but changes the shared database. Rejected.
2. **Local server adds members (chosen).** No database changes. First login needs the server.
3. **Add members by hand.** No code, but repeated for every user.

Chosen by the developer's requirement to leave the database as it is.

## Architecture

Layered, in `Swippers/src/`:

```
app/           screens only (Expo Router): login, rooms, rooms/[roomId]
components/    reusable UI: room row, message item, composer, avatar
hooks/         screen logic and state: auth, rooms, messages, notifications
repositories/  all access to Supabase and the local server
services/      device features: social login, image picker, notifications
models/        TypeScript types
config/        the four rooms: fixed id, name, description (also used by the server)
lib/           Supabase client, error handling
```

Screens call hooks, hooks call repositories and services, only repositories talk to Supabase and
the server. Old screens, components, helpers and unused packages are removed on this branch.
`SwippersConcept/` is untouched. App name, bundle id and `siwppers://` scheme stay.

### Local server

`Swippers/local-server/`, Node and TypeScript with its own `package.json`, started with
`npm run server`. It listens on the Mac only (the Android emulator reaches it through its host
address).

| Job | Behaviour |
|---|---|
| Create rooms | On start, adds the four `chatrooms` rows with their fixed ids if missing. |
| Join | The app sends the user's login token. The server verifies it and adds that user, and only that user, to the four rooms. |
| Notification choices | Verified users save a choice per room plus their device. Stored in a local file, outside git. |
| Send notifications | Checks the four rooms for new messages every few seconds and notifies opted-in members except the sender. Does not resend old messages after a restart. |

It never reads or writes any other room. Only people who log in to this app are added, not
every user of the shared database.

## Login and profiles

Supabase OAuth in the system browser, returning to the app through `siwppers://`. The session is
stored on the device in storage that can hold large OAuth sessions. On first login the app creates
the `users` row from the provider's name, with a generated unique username, and saves the
provider's picture as a profile picture if the user has none. Existing rows and pictures are
never overwritten. Without a picture, show initials. A user marked `is_banned` sees a dialog and
is signed out (builder's proposal). The room list has a sign-out button.

If the app is not yet a member of the rooms, it asks the server to join. If the server is not
running, show an explanation with a retry button. Members can chat without the server.

## Chat

- Page by time and id, 25 at a time. Merge new and old pages by message id so nothing doubles.
- While a room is open and the app is in the foreground, check for new messages every few seconds.
- Photos upload to `pictures/<user id>/chat/`. The message text holds a marker and the path. A
  marker counts as a photo only if the path is inside the sender's own folder. Anyone with the
  image's address can view it.
- Latest message per room decides the list order.

## Notifications

First send in a room with no saved choice shows a native dialog. Yes asks for system permission,
registers the device and saves the choice with the server. The choice is also kept on the device.
If the server cannot be reached, say so and ask again later. A bell in the room header changes the
choice. Tapping a notification opens `siwppers://rooms/<id>`.

**Limits to state when presenting:** the iPhone notification is simulated and works only on the
Simulator, one booted Simulator at a time. No notifications arrive unless the server is running.

## Screens and look

Native headers (large title on iPhone, Material style on Android), platform icons, system dialogs
and action sheets, pull to refresh, light and dark mode, Swippers red as accent.

```
Rooms                      < General            (bell)
 General              >    [a] Maria   Today 09:12
 Say hi to everyone        Hi all
 Training             >    [a] Jonas   Today 09:14
 Plan sessions             [photo]
                           (camera) [ Message...  ] (send)
```

Rooms: General, Training, Memes, Help. Borrowed ideas: own messages as right-aligned bubbles
(Messenger), a plain room list with descriptions (Discord), a one-tap camera button (Snapchat).

## Effects on the shared database

The app and server only add ordinary rows: four rooms, memberships, new user profiles, pictures
and messages. The other project may show the four rooms as unfamiliar chats for people who use
both apps, and photo messages there appear as text. Test accounts used only for the chat app
reduce the overlap. Development inspects the database read-only; rows are written only by running
the app and server. Automated tests never touch it.

## Errors

Repositories turn database and server errors into readable app errors. Screens show a retry state
for failed loads. A failed send keeps the text or photo so it can be retried. Missed messages are
fetched when the app returns to the foreground.

## Testing

Jest tests for sorting, paging and merging messages, photo markers, profile creation, server login
checks and notification recipients. Then a manual run of every acceptance test on the iPhone
Simulator and an Android emulator, with two accounts. The developer performs the sign-ins.

## Setup only the developer can do

1. Install Android Studio and create an emulator with Google Play.
2. Create a free Firebase project with Android package `com.lolgaming_1316.Siwppers`; download
   `google-services.json` and a service account key.
3. Put the Supabase secret key in `Swippers/local-server/.env`.
4. Check that Supabase's allowed redirect URLs include `siwppers://**`. This is a login setting,
   not a database change. If it is missing, login cannot return to the app until it is added;
   adding it leaves existing entries in place.
5. For Facebook, make sure the accounts used are listed on the Facebook app if it is in
   development mode.

Key files stay out of git. The README documents these steps and the architecture.

## Version control

Small commits on `chat-app`, one per working step, ending with a
`Co-Authored-By: Claude` line, which will show in the commit history. Nothing is pushed unless asked.

## Left to the builder

File names inside the layers, styling details, room wording, check intervals, the storage library
for the session, the photo marker format, notification payload format and server port.
