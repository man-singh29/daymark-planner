# Daymark

A quiet, personal planner for making room for the things you want to do and learn.

**Open the planner:** https://daymark-planner-3bce5.web.app/

## What it includes

- Daily to-do lists, weekly plans, and monthly goals
- Health check-ins for steps, protein, and gym days
- Skill practice tracking
- Gentle streaks, rest days, and health pauses
- A daily photo collection with weekly and monthly recaps

## Run locally

The app is a small static site. Serve this folder from a local web server and open `index.html` through `http://localhost` rather than opening the file directly. Google sign-in requires HTTPS or localhost.

For example, from this folder:

```powershell
npx --yes http-server .
```

Then open the localhost address printed by the server.

## Google Drive sync

On each device, open the hosted link, sign in with the same Google account, and connect Google Drive. Sync relies on the Google Drive API and the OAuth web client configured in `google-config.js`. The backup is stored in the app's hidden Drive `appData` folder; it does not appear in the regular Drive file list. Wait for the planner to confirm that it synced before expecting another device to receive changes.

The browser also keeps a local copy. Google Drive `appData` is not separately encrypted by this app, so keep access to your Google account protected. Photos are included in the planner backup and can make it larger.

## Deploy

This project is hosted on Firebase Hosting. After installing or using Firebase CLI and selecting the `daymark-planner-3bce5` project, deploy from this directory with:

```powershell
npx --yes firebase-tools deploy --only hosting
```

## Project files

- `index.html` — planner interface and app behavior
- `drive-sync.js` — Google Drive backup and restore
- `google-config.js` — public Google OAuth client ID configuration
- `firebase.json` and `.firebaserc` — Firebase Hosting configuration

This is a personal project. It has no server-side account system or separate access control; anyone with the hosted URL can open the app, while their planner data remains in their browser unless they connect Drive.
