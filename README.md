# FocusFlow — Focus & Productivity Dashboard

A responsive, browser-based focus workspace built with HTML, CSS, and vanilla JavaScript.

## Features
- Pomodoro focus, short-break, and long-break modes
- Accurate countdown using an end timestamp (not decrement-only intervals)
- Circular progress indicator and pause/resume/reset/skip controls
- Custom session duration (1–240 minutes)
- Task list with completion, deletion, and current-focus selection
- Ambient sound selector with volume control
- Daily focus time, completed sessions, completed tasks, and weekly focus chart
- Dark/light appearance
- Persistent tasks, settings, and session history via `localStorage`
- Responsive desktop, tablet, and mobile layouts
- Accessible labels, live announcements, and keyboard-operable controls

## Run locally
Open `index.html` in a modern browser. No build tools or server are required.

## Optional ambient audio
The sound selector expects these optional files:
- `audio/rain.mp3`
- `audio/forest.mp3`
- `audio/cafe.mp3`

The existing `audio/focus-music.mp3` file from the original project is preserved but is not used as one of the new ambience presets. Add appropriately licensed audio files before enabling those sounds in a public release.

## Deployment
This is a static site and can be deployed using GitHub Pages:
1. Push the project files to the repository's publishing branch.
2. In GitHub, open **Settings → Pages**.
3. Select the branch and root folder, then save.
4. Open the published Pages URL after the deployment workflow completes.

## Technical notes
- No backend or external API is required.
- All task/session data remains in the current browser's `localStorage`; it is not synced between devices.
- Session history is recorded only after a focus session reaches zero. Skipping or resetting a session does not count it as completed.
