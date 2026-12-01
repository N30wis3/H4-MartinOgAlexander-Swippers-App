# Swippers chat

A mobile chat app for iPhone and Android, built with React Native (Expo SDK 57) and TypeScript.
Users sign in with Google or Facebook and chat in four predefined rooms, with photos and
per-room push notifications. It runs locally; nothing is published.

Design and plan: `../docs/superpowers/specs/2026-12-01-chat-app-design.md` and
`../docs/superpowers/plans/2026-12-01-chat-app.md`.

## Setup (once)

1. **iPhone builds:** install Xcode and CocoaPods.

   ```bash
   brew install cocoapods
   ```

2. **Android builds:** install Android Studio and a Java 17 JDK, then create an emulator with
   **Google Play** (needed for Google login and push).

   ```bash
   brew install --cask android-studio zulu@17
   ```

   Open Android Studio once to download the SDK, then add this to `~/.zshrc`:

   ```bash
   export JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
   ```

3. **Firebase** (delivers Android notifications): create a free project and add an Android app
   with package name `com.lolgaming_1316.Siwppers`.
   - Save the downloaded `google-services.json` in this folder.
   - In Project settings > Service accounts, generate a private key and save it as
     `local-server/service-account.json`.
4. **Supabase login:** in Authentication > URL Configuration, make sure the redirect URLs
   include `siwppers://**`.
5. **App settings:** `.env` in this folder needs `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
6. **Server settings:** copy the example file and fill in the project address and the
   **secret** key. The secret key must never be put in the app or in git.

   ```bash
   cp local-server/.env.example local-server/.env
   ```

7. **Facebook:** while the Facebook app is in development mode, only accounts listed on it can
   sign in.

`google-services.json`, `local-server/.env`, `local-server/service-account.json` and
`local-server/data/` are ignored by git.

## Run

Start the local server in one terminal and leave it running:

```bash
cd local-server && npm install && npm run server
```

In another terminal, in this folder:

```bash
npm install
```

The first time, and after adding `google-services.json`, regenerate the native projects. This
replaces the `ios/` and `android/` folders, so do not keep hand-made changes there.

```bash
npx expo prebuild --clean
```

```bash
npx expo run:ios
```

```bash
npx expo run:android
```

Push needs a development build like this; it does not work in Expo Go.

**A real Android phone** over USB needs the server forwarded to it. Add
`EXPO_PUBLIC_LOCAL_SERVER_URL=http://localhost:4000` to `.env`, restart the app and run:

```bash
adb reverse tcp:4000 tcp:4000
```

## Test

```bash
npm test && npx tsc --noEmit && npm run lint
```

```bash
cd local-server && npm test && npm run typecheck
```

The tests use stand-ins and never contact Supabase or Firebase. The manual acceptance tests
are listed in [`../docs/acceptance-test.md`](../docs/acceptance-test.md).

## Architecture

A layered architecture. Each layer only uses the one below it.

```
 app/ + components/    screens and reusable UI
        |
 hooks/                screen logic and state
        |
 repositories/         all data access          services/  device features
        |                                       (login, camera, notifications)
 Supabase and the local server

 models/  types      config/  rooms and settings      lib/  rules without UI (unit tested)
```

Repositories and services are created by functions that take their dependencies, so tests can
pass stand-ins.

| Folder | Contents |
|---|---|
| `src/app` | Screens: login, room list, chat room |
| `src/components` | Room row, message, input field, avatar, login button, bell |
| `src/hooks` | Session, rooms, messages, photos, notifications |
| `src/repositories` | Profiles, rooms, messages, photos, server, saved choices |
| `src/lib` | Message paging and merging, sorting, formatting, session rules |
| `local-server` | Room membership, notification choices, push delivery |

## Working with the existing database

The Supabase database is shared with another project, so the app uses it **without changing
tables, security rules, functions or storage buckets**.

| The database... | So the app... |
|---|---|
| lets only room members read and send messages, and users cannot add themselves | asks the local server to add them at first login |
| has no columns for room names | defines the rooms in `src/config/rooms.json` |
| has only a text column in `messages` | stores a photo as `[photo]:<user id>/chat/<file>`, accepted only from the sender's own folder |
| has no live updates enabled | checks for new messages every 3 seconds |
| has no tables for notifications | keeps choices in `local-server/data/` and on the phone |

The app adds ordinary rows only: four rooms, memberships, profiles, pictures and messages.
The other project may show the rooms as unfamiliar chats, and photo messages as text.

## Push notifications

The first time you send a message in a room, the app asks whether to notify you. The bell in the
room header changes the answer. Tapping a notification opens the room.

Known limits:

- The local server must be running for notifications, for saving a choice and for a user's
  first login.
- **iPhone notifications are simulated.** Real delivery needs a paid Apple account. The server
  uses `xcrun simctl push`, which works only on the Simulator, with one Simulator booted.
  A real iPhone gets none.
- Messages sent while the server is off are not announced later.
- If you sign out while the server is off, the phone can receive your notifications until
  someone else signs in on it with the server running.
- Chat photos are in a public bucket: anyone who has a photo's address can open it.
