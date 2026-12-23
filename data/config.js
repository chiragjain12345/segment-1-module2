/* Segment 1 · runtime configuration. Edit these values without touching the code. */
window.SEG1_CONFIG = {
  segmentId: 'module2-segment1',
  stateVersion: 1,

  // Route: Stage 1.5 is hidden by default ("Hide 1.5").
  enableStage15: false,

  // Editable person-in-charge name (also editable in Settings at runtime).
  picName: 'Sam',

  // Article links were not supplied. With null, the included reading cards are used.
  articleUrls: {
    signsCom: null, // 1.3.1 "Open the Signs.com article"
    smi: null       // 1.3.5a "Open the SMI article"
  },

  // Where "Continue to Segment 2" goes. With null, a local completed state with review is shown.
  segment2Url: null,

  // Recorded audio can replace speech synthesis cue by cue.
  // Key format: "<screenId>/<speaker>/<index>", e.g. "1.1.1/PIC/0": "assets/audio/1-1-1-pic-0.mp3"
  audioCues: {},

  speech: {
    lang: 'en-GB',          // speech synthesis + recognition language
    badgeMaxSeconds: 20,    // 1.1.2 recording cap
    maxSeconds: 30,         // other recordings
    badgeTypingAfter: 2     // allow typing after this many unsuccessful badge attempts
  }
};
