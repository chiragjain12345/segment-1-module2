# Segment 1 – Your First Morning

An interactive lesson in plain HTML, CSS and JavaScript, with no build step and no dependencies. The learner arrives on their first morning, gets a staff badge and photographs the workplace signs. They then decode the signs, approve new workshop signs, report to reception and help their cousin at a railway station.

`Segment_1_CLAUDE.md` is the specification. This folder implements all 38 screen records. Stage 1.5 is built but hidden by default:

| Route | Screens | How to choose it |
|---|---|---|
| Default | 34 (1.4.5 goes to 1.6.1, and the cousin is introduced at the station) | `enableStage15: false` (default) |
| Expanded | 38 (adds 1.5.1–1.5.4) | `enableStage15: true`, `?route=expanded`, or the dev panel |

## Look and layout

The interface follows the Segment 3 / Segment 5 design system (segment3.vercel.app): a navy frame around a rounded light panel, the Outfit typeface, round white icon buttons, navy pill buttons on a dark lip, white cards, green "right" and amber "not quite" feedback, and Swiftee the mascot.

- **Learning path (first screen):** the stages on the left, with Swiftee on the chosen stage. The chosen stage shows on the right with its description, screen count, time, a Start / Continue / Review button and its picture in dashed rings. Later stages stay locked until the earlier ones are done. The header's round Back button reopens this page at any time.
- **Lesson screens:** the title and a stage chip at top left; dots for the screens of the current stage in the centre; Replay, My Signs, My Notes, My Words, Settings and Full screen at top right; sound on/off at bottom left; Previous screen and the main action at bottom right.
- The design files are `css/theme.css` (loaded after `css/app.css`), `assets/fonts/outfit/` and `assets/swiftee/` with `js/core/swiftee.js`.

## Run it

Serve the folder over HTTP; opening `index.html` from disk is not supported. From this folder:

```bash
python3 -m http.server 8765
# then open http://localhost:8765
```

The microphone (**Record**) works only on `localhost` or HTTPS, and only after the learner chooses to allow it in the consent dialog. Typing is always available as an alternative.

## Folder layout

```
index.html            App shell: top bar, stage, dock, toasts
css/app.css           Layout and component styles: desktop, tablet, portrait phone reflow, reduced motion
css/theme.css         Design system layer (Segment 3 / Segment 5 look), loaded after app.css
data/config.js        Settings you can edit without changing code (below)
data/manifest.js      Assets, sign/place catalogue, hotspot rectangles, sign groups and colours
data/screens.js       38 screen records: copy, cues, answer keys, feedback, glossary
data/audio.js         Map from spoken line to its pre-recorded MP3 (assets/audio/)
js/core/              util, logic (pure rules), store (save/resume), audio (speech + SFX),
                      voice (record / recognise / type), scene (contain-fit frames, crops),
                      signs (layered SVG sign renderer), ui (panels, dialogs, map, dev panel)
js/stages/            One file per stage group, each registering activity kinds
js/app.js             Router, history, progress, completion event, per-screen context
js/selftest.js        Automated browser test harness (?selftest=1)
assets/               The 21 supplied images (original filenames, unmodified)
assets/derived/picto/ Pictograms cut from Signs_overview.png (white and dark versions)
assets/fallback/      meeting-room.svg: the only fallback illustration (no supplied image)
docs/screenshots/     QA screenshots (desktop, tablet, phone) referenced by TEST_REPORT.md
```

## Voice

All 56 dialogue lines and the 3 glossary words are pre-recorded with ElevenLabs (model `eleven_multilingual_v2`, Indian-English voices) in `assets/audio/` (59 MP3 files, about 2 MB). `data/audio.js` maps each `"<speaker>|<exact text>"` to its file.

| Speaker | Voice |
|---|---|
| Narrator | Anya – Storyteller & Educator |
| Person in charge | Ranbir Merchant – Warm & Friendly |
| Cousin | Dev Shah – Warm and Professional |
| Glossary words ("Hear it") | Anya |

- **No API key at runtime:** the files were generated once by a build script that read the key from an environment variable. The key is not stored in this folder.
- **Fallback:** a line plays from its file when its text matches exactly. Otherwise the browser's speech synthesis reads it. This happens, for example, after the person in charge is renamed in Settings (the default is "Sam"), or when a file fails to load.
- **After changing dialogue text:** regenerate the files, or the changed lines fall back to synthesis. The self-test check "Every dialogue line has a recording" lists any line without a file.

## Configuration (`data/config.js`)

| Key | Default | Purpose |
|---|---|---|
| `enableStage15` | `false` | Show Stage 1.5 (expanded route). |
| `picName` | `'Sam'` | Name of the person in charge. Can also be changed at runtime in Settings. |
| `articleUrls.signsCom`, `articleUrls.smi` | `null` | Article links for 1.3.1 and 1.3.5a. With `null`, the built-in reading cards are used. |
| `segment2Url` | `null` | Target of "Continue to Segment 2". With `null`, a local completion summary is shown. |
| `audioCues` | `{}` | Recorded audio that replaces speech synthesis, cue by cue. Key format: `"<screenId>/<speaker>/<index>"` (for example, `"1.1.1/PIC/0": "assets/audio/1-1-1-pic-0.mp3"`). |
| `speech.lang` | `'en-GB'` | Language for synthesis and recognition. |
| `speech.badgeMaxSeconds` / `maxSeconds` | `20` / `30` | Recording limits. |
| `speech.badgeTypingAfter` | `2` | Unsuccessful badge attempts allowed before typing is offered. |

## URL parameters (testing and review)

| Parameter | Effect |
|---|---|
| `?screen=1.6.4` | Open a specific screen. A hidden 1.5 screen redirects to 1.6.1. |
| `?route=expanded` / `?route=default` | Turn Stage 1.5 on or off and save the choice. |
| `?seed=walk` / `?seed=all` | Fill in demo progress: the walk, or everything up to the workshop. Use this to review later screens directly. |
| `?nostart=1` | Skip the learning path page and open the lesson directly. |
| `?fast=1` | Shorten narration timing; no speech audio. |
| `?dev=1` | Show the **Dev** button in the top bar. |
| `?selftest=1` | Run the automated test harness (see below). It uses its own storage key, so learner progress is not affected. |

### Hidden dev panel

Open it with **Shift + Alt + D**, by triple-clicking the stage label in the top bar, or with the Dev button (`?dev=1`). From the panel you can:
- jump to any screen;
- turn Stage 1.5 on or off;
- show hotspot outlines;
- seed demo progress;
- reset progress.

## Saving, privacy and completion

- **Saving:** progress is saved locally only, in `localStorage` with an IndexedDB mirror. If neither is available, it is kept in memory and the learner is told. The menu has a **Start over** option.
- **Recordings:** recordings stay in the page's memory for replay. They are discarded when the learner leaves the screen and are never uploaded. Speech recognition runs only after explicit consent, and "Record only" or "Type instead" are always available.
- **Completion event:** the segment emits `segmentComplete` once, as a DOM `CustomEvent` on `window` and as a `postMessage` to the parent frame:

  ```js
  window.addEventListener('segmentComplete', e => console.log(e.detail));
  // detail: { segment, version, route, completedAt, screensCompleted, signsCaptured, frozenCount,
  //           groupsCorrect, repairs, approvedSigns, pins, words, codeChecked }
  // Badge details, spoken or typed responses and recordings are not included.
  ```

- **No secrets:** the code has no credentials, tracking or external calls. Drive links are not used at runtime; assets are served from `assets/`.

## Running the automated tests

With the server running, open `http://localhost:8765/?selftest=1` in Chrome. The page title becomes `SELFTEST PASS n/n`, and the results appear in `<pre id="selftest-results">`. To run it headless:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --virtual-time-budget=180000 --dump-dom "http://127.0.0.1:8765/?selftest=1" | grep -o '<title>[^<]*'
```

`TEST_REPORT.md` lists what was tested, what was not, and the inputs that are still missing.

## Layout and Swift AI Academy player (module-1-segment-1 style)

- **Stage view.** The header and the stage share a centred column of about 1080 px, inside the player's centre 1200 px.
  - Header, left to right: back (to "Your stages"), this stage's dots, the screen title.
  - Header right: replay, sound, full screen.
  - Bottom left: a ☰ menu with Your stages, My Signs, My Notes, My Words and Settings.
- **Platform contract.** `js/saa-bridge.js` is loaded first.
  - In the player (framed), progress is not kept in browser storage. It is saved with `SAA.saveState` (the badge name is left out) and restored from `SAA.onContext`.
  - When the segment finishes, `SAA.complete()` is called alongside the single `segmentComplete` event.
  - Opened on its own, the lesson still saves to localStorage/IndexedDB, with Reset in Settings.
# segment-1-module2
