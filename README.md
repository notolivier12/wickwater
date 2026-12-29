# Wickwater

A one-thumb lighthouse game for iPhone. The game is in `www/`, and `ios/` is the Xcode project around it.

Play it: https://notolivier12.github.io/wickwater/

Every push to `main` that changes `www/` updates that page. The steps below are only for the App Store.

## Before anything else
1. Join the Apple Developer Program at developer.apple.com (99 USD a year; the account holder must be a legal adult).
2. Install Node 24 or later, then run `npm install` in this folder. Xcode needs the files it downloads.
3. Pick your own app ID and set it: `npm run set-id com.yourname.wickwater`
4. Run `npm run sync`

## With a Mac
1. `npm run open` opens the project in Xcode (26 or later).
2. App target, Signing & Capabilities: choose your team.
3. Plug in your iPhone and press Run. Play it properly before you submit.
4. In App Store Connect, create the app with the same app ID.
5. In Xcode: Product, Archive, then Distribute App, App Store Connect.

## Without a Mac
Push this folder to a private GitHub repository. In App Store Connect create the app, and an API key with the Admin role
(Users and Access, Integrations). Add these repository secrets, then run the "iOS" workflow by hand:
`APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the full text of the .p8 file).
The build appears in TestFlight, where you can install it on your iPhone.

## Submitting
Everything to paste or upload is in `store/`. For later updates, raise `MARKETING_VERSION` in Xcode.

## Changing the game
`npm run play`, then open http://localhost:8080. Difficulty is at the top of `www/game.js` and in `startNight` and `spawn`.
Drawing is in `art.js`, sound in `sound.js`. Run `npm run sync` afterwards.

The typeface is Londrina Solid (SIL Open Font License). All art and sound are made in code.
