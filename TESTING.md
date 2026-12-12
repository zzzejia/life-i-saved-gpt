# Release checks

The first release was exercised in headless Chrome on December 11, 2026. All screenshots and committed fixtures use invented data. The browser size was 390 × 844 with touch and a 2× pixel ratio for the main path. A second run used a 375 × 667 viewport and a 1440 × 900 desktop with reduced motion.

| Control | Immediate response and completion | Failure or repeat |
| --- | --- | --- |
| Guide, menu, privacy | Tapping opens a labeled native sheet. Close, Escape and back controls return to the map or list. | Guide and source links leave the tab intact. External account sign-in was not exercised. |
| Sample and island shortcuts | Show indeterminate progress then the map or the selected list. | One active worker. Cancel terminates reading. A 30-second deadline offers retry. |
| Choose files or drop | Open a picker or read the dropped files, then show the unique save count. | Empty and corrupt inputs show recovery steps. An existing import blocks replacement. The picker resets for the same file. |
| Islands, next, previous, save | Bounded pages of 20. Each save opens evidence, optional Instagram link and editable fields. | Back discards edits. Save applies the selected topic and state, closes the sheet and announces the change. Synthetic links were never opened. |
| Map details and reel filter | Show coverage and switch between all saves and reel URLs. | Switching back keeps edits. Filter only appears for mixed data. |
| Share my map | Preview the finished file before any handoff. | Tested a stalled encoder, a second encoding failure and closing mid-render. |
| Download PNG | A real file downloaded and the test checked its PNG dimensions. | Fast repeats are suppressed. Long-press available on the preview. The browser cannot confirm that a person kept the file. |
| Share picture | Show a busy state. The device handles the handoff. | Success, cancellation and failure used simulated browser responses. The share screenshots illustrate those states. Delivery to a physical device or social app was not verified. |
| Feedback | Validation, sending, success. Two immediate submit attempts produced one row per test message in the hosted database. | A blocked request left the draft intact and offered retry with the same message ID. |
| Delete | Confirm or cancel, then remove in-memory state and return to landing. | The original file, sent feedback, anonymous counters and copies saved elsewhere remain. |
| Refresh totals | Disable while loading and display the time checked. | A failed request offers another refresh. |

The live phone test limited download and upload to 60,000 bytes per second with 400 ms latency through first sample generation. It checked requests for synthetic markers, imported a ZIP, toggled reel-only mode, marked an item, deleted the map and labeled a creator’s uncharted saves. The second run covered a 2,000-row drop and forced the fallback encoder. The parser was separately checked in memory against an older published export. Topic accuracy on a representative set of current exports remains unmeasured.

Browser guidance used for the interface came from the Modern Web Guidance dialog and motion guides. See [the tests](tests/) for the runnable checks.
