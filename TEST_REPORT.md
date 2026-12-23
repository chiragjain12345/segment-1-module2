# Test report – Segment 1 "Your First Morning"

Date: 23 December 2026. Browser: Google Chrome (headless, `--headless=new`) on macOS, served from `python3 -m http.server` on 127.0.0.1.

## 0. Redesign (23 December 2026)

The interface was restyled to the Segment 3 / Segment 5 design system, and the start screen was replaced by a learning-path page. Content and logic are unchanged. After the redesign:
- The self-test still passes 172 / 172.
- All 38 screens and the learning path fit a 390 px phone width.
- In the browser, Start on the path opens the lesson, the header's Back reopens the path (now showing Continue and Start over), and the path's Back returns to the lesson.
- Two bugs were found and fixed during this check:
  - the path page failed to open once any progress existed (a handler was used before it was defined);
  - on phones, the camera tray was pushed 47 px off screen.

Screenshots in `docs/screenshots/` predate the redesign.

## 0b. Recorded voice (23 December 2026)

- 59 ElevenLabs recordings were added (56 dialogue lines and 3 glossary words), with matching by exact text.
- The self-test now has **174 checks, all passing**. Two are new:
  - every dialogue line has a recording;
  - every recording is served.
- In headless Chrome, the first screen requested the correct file for its first line.
- **Not tested:** listening to the audio, which needs a real browser with sound. Headless Chrome has no audio output, so it never reports playback ending; the lesson's timer moves it on instead.

## 1. Summary

| Check | Result |
|---|---|
| Automated browser self-test (`?selftest=1`) | **172 / 172 pass** (final run after all fixes) |
| Screens rendered without errors, both routes | 38 / 38 (default 34, expanded 38) |
| Uncaught JavaScript errors during the full test run | 0 |
| Horizontal overflow at 390 px phone width | none, on all 38 screens |
| Visual review (screenshots) | desktop 1920×1080, tablet 1024×768, phone 390×844. See `docs/screenshots/` |

## 2. What the automated self-test covers

`js/selftest.js` drives the real interface in a browser. It clicks buttons, types into fields, drags the camera finder and presses the shutter. It runs against a separate storage key, so learner progress is never touched.

**Routes and data**
- 38 records, unique ids, an activity for every screen kind.
- Default route: 34 screens, and Continue from 1.4.5 goes to 1.6.1.
- Expanded route: 38 screens, and 1.4.5 goes to 1.5.1.
- Hiding 1.5 removes it from Back history.
- Every screen renders on both routes.

**Assets**
- All 21 supplied images and the fallback load.
- Natural sizes match the manifest.
- The derived pictograms load.

**Camera game (1.2.x)**
- Every one of the 12 signs can be captured.
- A partial frame gives a hint and does not capture.
- A duplicate does not increase the count; an empty shot is handled.
- The poster and menu go to Other Photos only.
- With overlapping targets, the nearest uncollected sign is chosen.
- The guided screen completes after the first photo.
- An incomplete walk triggers the "look again" check.

**Recall (1.2.6)**
- The count is frozen before the guess, and the reveal shows the frozen count.
- Missed signs are added with New tags only after the reveal.
- The original count survives the album being completed.
- The prediction is saved.

**Decoding (1.3.x)**
- Answer keys: group totals 2/3/3/3/1; reading answers B/B/B; 15 code slots, with red used twice.
- Red questions answer No; "Yes" is a retry.
- Ear protection is B; "Walk carefully" is correct.
- A wrong group returns the photo; 12 classifications lock.
- Five repairs, five explore reveals, and the code card is saved.

**Workshop (1.4.x)**
- The unchanged glasses sign is not approved; a blue circle is approved.
- Reset restores the active sign only.
- Three unique approvals; approving again is safe.

**Language parsing (pure functions)**
- Badge: name and job; "I'm …"; a missing job is detected; asking the person's name is detected.
- Report: model answer gives two valid pairs; a missing place is caught; a wrong place is invalid; synonyms and split clauses work.
- Staff and platform warnings: action plus reason; a missing reason; an unclear answer.
- The highlight accepts sentence 2.

**Flows (1.6–1.8)**
- Badge follow-up fills in the job.
- Both the initial and revised mystery answers are kept.
- Flammable is saved to My Words.
- Report:
  - no pin is placed without a place;
  - a follow-up adds the missing place;
  - two follow-ups lead to manual placement;
  - a manual pin in the wrong room is refused;
  - a verified pin saves the map.
- Warnings: without a reason, the cousin asks why and no model is shown. With an action and a reason, the model is shown. The platform success moves the cousin to safety (A20).

**Completion, navigation and errors**
- `segmentComplete` is emitted exactly once, and its payload excludes badge and speech data.
- Back history works.
- My Signs opens and returns to the same screen.
- No uncaught errors.

## 3. Visual review and fixes made

I captured and reviewed screenshots of the major screens at each size:
- **Desktop:** 1.1.2, 1.2.3, 1.2.5, 1.2.6, 1.3.3, 1.3.4a–c, 1.4.2, 1.6.1, 1.6.4, 1.6.5, 1.7.2, 1.8.1, 1.8.2.
- **Tablet:** 1.1.2, 1.2.3, 1.3.3, 1.3.4b, 1.4.2, 1.7.2, 1.8.2.
- **Phone:** 1.1.2, 1.2.3, 1.3.3, 1.3.4b, 1.4.2, 1.6.4, 1.7.2, 1.8.3.

Issues found and fixed:

| Screen | Issue | Fix |
|---|---|---|
| 1.1.2 | Badge too tall; Record button cut off | Badge reduced to 11 rem |
| 1.7.2 and other voice panels | "Type instead" hidden by the panel's scroll area | Moved into the Record row |
| 1.2.x camera | "Fallback art" tag overlapped the Finish button | Tag moved to the top centre |
| 1.3.3 sort tiles, photo roll | Photos showed parts of neighbouring signs | Tight crops (sign plus a 10% margin); the original finder rectangle is kept as provenance |
| 1.7.2 photo roll | Photos collapsed to zero width (empty tray) | Fixed the CSS width |
| Phone, 1.7.2 (and any wide panel) | Page grew to 813 px wide because of the photo roll's intrinsic width | Grid column `minmax(0,1fr)`; min-width 0 in the dock and panel. All 38 screens checked at 390 px |

A note on tooling: headless Chrome sometimes freezes CSS entrance animations at frame 0 under virtual time. As a result, one capture of 1.2.6 in its "already answered" state looked empty. With animations disabled, the same state renders correctly: the sticky note, the saved prediction and feedback. Normal browsers are not affected. Headless Chrome also cannot make a window narrower than 500 px, so phone screenshots were rendered inside a 390×844 iframe.

## 4. Not tested (needs a real device or person)

- **Real microphone and speech recognition.** MediaRecorder, the consent dialog paths and `webkitSpeechRecognition` were exercised only through their fallbacks. Headless Chrome has no microphone, and typed input goes through the same `onSubmit` path. Test on Chrome desktop and Android, and on Safari iOS (no SpeechRecognition there, so "Record only" and typing apply).
- **Audible speech synthesis.** Voice choice, `en-GB` availability and timing were not listened to. Tests run in fast mode, where cue timing is simulated.
- **Touch devices.** Drag-to-sort and dragging the camera finder use Pointer Events and were tested with synthetic pointer events, not real touch screens. Tap alternatives exist for both.
- **Screen readers.** ARIA roles, labels, live regions and focus management are in place. They were not tested with VoiceOver or NVDA.
- **Browsers other than Chrome** (Safari, Firefox, Edge) and older devices.
- **Recovery after real storage loss**, such as private mode or storage being blocked. The memory-only fallback is implemented and shows a toast.

## 5. Temporary or generated media

- **Voice:** ElevenLabs recordings (`assets/audio/`, mapped in `data/audio.js`). Speech synthesis remains as the fallback.
- **`assets/fallback/meeting-room.svg`**: no meeting-room illustration was supplied. This SVG interior is the only fallback art and is labelled as fallback in the camera view. Its two signs (Fire Alarm, Fire Exit) are cut from `Signs_overview.png`.
- **`assets/derived/picto/*`**: 18 pictograms extracted from `Signs_overview.png`, each with white and dark versions. They are used by the SVG sign renderer (sorting, code card, repairs, workshop editor). The helmet pictogram is drawn in SVG.
- **Sound effects** are synthesised with WebAudio: shutter, success, soft retry, chime and pin.
- **Font and mascot:** Outfit (variable font) and the Swiftee sprite sheets are copied from the Segment 3 site into `assets/fonts/outfit/` and `assets/swiftee/`.

## 6. Missing editorial inputs

| Item | Current behaviour |
|---|---|
| Signs.com and SMI article URLs (1.3.1, 1.3.5a) | `null`: the built-in reading cards are shown, and the article button is hidden |
| Segment 2 URL (1.8.3) | `null`: a local completion summary with "Segment 2 coming next" is shown |
| Reading passage R-A2 (1.5.x) | Provisional text in `data/screens.js`, marked for editorial review |
| Recorded audio | Generated with ElevenLabs. Replace with studio recordings if wanted |
| Glossary entries for 1.5 ("clue/clues", "language") | Provisional definitions |

## 7. Editorial copy corrections applied

- "Let us check out" → "Let us check."
- "ecxpalin" → "explain"
- "Look for signs in the pantry?" → "Look for signs in the pantry."

## 8. Asset placement decisions

Where the specification left room for interpretation, these assignments were used:
- **Reception and entrance:**
  - A19 is the 1.1.1 entrance shot and also 1.7.1.
  - A08 is the 1.1.1 welcome, 1.1.4 and 1.8.3.
  - A06 is 1.7.2 and 1.7.3.
- **Pantry:**
  - A01 is the pantry walk.
  - A02 is the 1.6.3 wet-floor scene.
- **Railway station:**
  - A03 is the 1.8.1 staff door, used as the scene and not as an invitation.
  - A14 is 1.8.2, with A20 shown when the cousin moves to safety.
  - A09 is the cousin's avatar in chat and introductions.
- **Boards and workshop:**
  - A15 (blurred) is the backdrop for board screens.
  - A05 is used for 1.4.1 and behind the workshop editor.
- **Signs sheet:** A16 is used only as a source for crops and pictograms; it is not shown whole.

## 0c. Layout pass (module-1-segment-1) and SAA bridge

- Self-test: PASS 174/174 at 1600×900 and at 960×540.
- Screenshots checked at 1280×720, 960×540 and 390×844 (phone, inside a frame, so player mode ran: no browser storage, fresh start after the 1.5 s context wait).
- API key: not present in the project folder.
