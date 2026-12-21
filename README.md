# Daga Games

Eight cozy brain games in one sparkly iPhone app: Pop Words, Grid Recall, Pink Express, Pretty Familiar,
Pourfect, PuppyDoku, Battleships and Mosaic.

Every game shares one look (a plum night sky, one pair of fonts, one set of buttons) and one frame: the same
top bar, score pills, pause sheet, how-to-play sheet and results screen. Only the playfield belongs to the game.

## Run it on your iPhone

You need a Mac with Xcode 26 or newer and Node 22 or newer.

```bash
npm install
npm run ios
```

`npm run ios` builds the games, copies them into the iOS project and opens Xcode. Then, in Xcode:

1. Click **App** in the left sidebar, then the **App** target, then **Signing & Capabilities**.
2. Pick your **Team**. If Xcode says the bundle identifier is taken, change `com.dagagames.app` to one of your own.
3. Choose your iPhone (or a simulator) at the top of the window and press **Run**.

Always start from `npm run ios` (or `npm run sync`) after changing anything in `src/`, so the app gets the fresh build.

## Try it in a browser

```bash
npm run dev
```

Open the address it prints. A phone-sized window shows it best.

## Where things live

| Folder | What is in it |
| --- | --- |
| `src/styles/` | The design system: colours, type, buttons, sheets, the game frame. Start with `tokens.css`. |
| `src/kit/` | Shared parts every game uses: the game frame (`shell.js`), saving, sounds, haptics, sparkle effects, icons. |
| `src/hub/` | The home screen, the Sparkle jar and Settings. |
| `src/brand/` | The unicorn. The app icon and launch screen are drawn from it. |
| `src/games/<name>/` | One folder per game. `index.js` is the game, `style.css` is its playfield. |
| `src/games/glyphs.js` | The eight game logos. |
| `ios/` | The Xcode project (Capacitor 8). iPhone only, portrait only, iOS 16.4 and up. |

## For the App Store

| File | What it is for |
| --- | --- |
| `store/screenshots/` | Nine App Store screenshots, 1290 by 2796, ready to upload to the 6.9 inch iPhone slot. |
| `PRIVACY.md` | The privacy policy. Its GitHub page is the Privacy Policy URL in App Store Connect. |
| `SUPPORT.md` | The support page. Its GitHub page is the Support URL in App Store Connect. |
| `ios/App/App/PrivacyInfo.xcprivacy` | Apple's privacy manifest. It declares that the app saves progress on the device and collects nothing. |

The version is 1.0. Apple wants a higher build number for every upload, so run `npm run build-number 2` (then 3, and so on) before archiving. The number is kept in your own copy of the Xcode project.

## How a game plugs in

A game is one module that exports its name, tagline, accent colour, logo, three how-to-play steps and a
`mount(ctx)` function. The frame hands it a stage to draw on and looks after the rest:

- `ctx.setStats`, `ctx.stat` for the three pills under the title
- `ctx.setTray` for the action buttons along the bottom
- `ctx.store` for saved progress, `ctx.sfx` and `ctx.haptic` for feedback
- `ctx.finish({ sparkles, title, score, pills })` for the results screen

To add a game, make a folder in `src/games/`, export that module, and add it to `src/games/index.js`.

## Notes

- Progress is saved on the phone with Capacitor Preferences. Nothing leaves the device.
- Sounds are synthesised on the fly, so there are no audio files to ship. Sound and haptics have switches in
  Settings and in every pause sheet.
- Pretty Familiar, Mosaic and Pop Words keep the game engines from their first versions (`engine.js` in each
  folder, carried over as built), with new screens on top. Pink Express keeps its whole simulation and scenery
  in `engine.js`. The other games are written out in full.
