# Acceptance test run

The acceptance tests of the assignment (`CrossPlatformApp.pdf`). Setup is described in
`Swippers/README.md`. Use two accounts, one per device, with the local server running.

**Status on 2026-12-01: no manual test has been run.** The Mac had no CocoaPods or Android
Studio, and the Firebase files and server secret key did not exist yet. Automated tests pass
and both JavaScript bundles build, which does not replace the runs below.

Mark each cell `pass`, `fail` or `not run`.

| # | Test | iPhone Simulator | Android |
|---|---|---|---|
| | **Splash screen and login** | | |
| 1 | The splash screen shows while the app starts | not run | not run |
| 2 | The Google icon button signs in | not run | not run |
| 3 | The Facebook icon button signs in | not run | not run |
| 4 | After login the room overview is shown | not run | not run |
| 5 | A login error shows a dialog (for example: turn off the network) | not run | not run |
| | **Room overview** | | |
| 6 | Every room shows a name and a short description | not run | not run |
| 7 | Every room shows a chevron | not run | not run |
| 8 | Rooms are sorted by newest message when loaded | not run | not run |
| 9 | Pull to refresh reloads and re-sorts the list | not run | not run |
| 10 | Tapping a room opens it | not run | not run |
| | **Send and receive messages** | | |
| 11 | The newest 25 messages load on opening (needs more than 25) | not run | not run |
| 12 | Scrolling up loads older messages | not run | not run |
| 13 | A message from the other device appears by itself | not run | not run |
| 14 | Activating the input field opens the keyboard, and the field stays visible | not run | not run |
| 15 | Send button and keyboard send both send, and the message is added | not run | not run |
| 16 | A message shows avatar, name, text, date and time | not run | not run |
| | **Push** | | |
| 17 | Sending the first message in a room asks about notifications | not run | not run |
| 18 | An opted-in user is notified of others' messages (iPhone: simulated) | not run | not run |
| 19 | An opted-out user is not notified | not run | not run |
| 20 | Tapping a notification opens that room, app in background | not run | not run |
| 21 | Tapping a notification opens that room, app closed | not run | not run |
| | **Pictures** | | |
| 22 | A photo from the camera can be sent (Simulator has no camera) | not run | not run |
| 23 | A photo from the gallery can be sent | not run | not run |
| 24 | Photos appear in the same list as messages | not run | not run |
| | **Remembered between runs** | | |
| 25 | After closing and reopening, the user is still signed in | not run | not run |
| 26 | The notification choice is remembered | not run | not run |
| | **Difficult cases** | | |
| 27 | A second user signing in on the same phone gets none of the first user's notifications | not run | not run |
| 28 | Server off at a new user's first login: explanation and retry | not run | not run |
| 29 | Server off when saving a choice: explanation, asked again next time | not run | not run |
| 30 | More than 25 messages arrive while the app is in the background: all appear once | not run | not run |
| 31 | Starting offline when signed in: retry screen, still signed in afterwards | not run | not run |
| 32 | A signed-in user still cannot see the other project's private chats | not run | not run |
