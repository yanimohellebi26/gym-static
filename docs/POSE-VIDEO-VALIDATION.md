# Real-video validation — 6 November 2026

**Verdict: the pose detector runs, but automatic repetition counting and form assessment are not reliable enough on these real videos.** The earlier automated checks established loading, controls and synthetic counting behavior; they did not establish accuracy on moving people.

## Method

Six existing exercise clips were downloaded into the ignored `artifacts/pose-real/videos/` directory. They were imported through the actual exercise → coach → video file flow in Chrome, using the real bundled MediaPipe JS, WASM and Lite model. Only account storage was isolated with the existing UI test server. No pose outputs were mocked or replaced.

Source frames were inspected at half-second intervals before inference to identify complete movements and clip boundaries. Counts below are visual observations, not values copied from another project's counter. All clips were played at their original speed. Diagnostic instrumentation wrapped `PoseLandmarker.detectForVideo` to record its real return value, then read the resulting app HUD. It did not change model results or exercise rules.

## Observed results

Results in this table are from the final Chrome run after the startup fix described below.

| Clip | Visual observation | App result | Assessment |
| --- | --- | --- | --- |
| [Bodyweight squat](https://github.com/Shalbulov/exercise_counter/blob/main/videos/squat.mp4), 12.67 s | Two complete cycles; third cut off before returning upright | **0 reps**; measurements available on about 95% of sampled frames | Failed counting. An earlier run counted 1. The tracked knee's projected angle did not consistently cross the fixed 105° target long enough. |
| [Push-ups](https://github.com/Shalbulov/exercise_counter/blob/main/videos/pushup_full.mp4), 11.64 s | Three complete cycles; camera looks diagonally toward the front | **No measurement**; asks for a side view throughout | The viewpoint guard rejects this footage. No evidence of successful counting or form assessment here. |
| [Alternating dumbbell curls](https://github.com/Shalbulov/exercise_counter/blob/main/videos/bicep_curl.mp4), 10.01 s | Arms alternate; near arm reaches beyond the right edge, far arm is partly hidden; boundary movements are incomplete | **0 reps**; approximately 3% of sampled frames produce an angle | Framing/occlusion refusal. Example detected shoulder/elbow x coordinates exceeded 1.0; the far wrist had low visibility. Per-arm accuracy is not established. |
| [Barbell squat, FitnessScape](https://commons.wikimedia.org/wiki/File:Squat_-_exercise_demonstration_video.webm), 7.10 s | Two complete cycles, rear oblique view, ankles at/cut by the lower edge | **No stable measurement**, 0 reps | Framing guard repeatedly resets tracking. This is not a successful counting result. |
| [Bench press, FitnessScape](https://commons.wikimedia.org/wiki/File:Bench_press_-_exercise_demonstration_video.webm), 7.10 s | One unambiguous complete middle cycle; the clip begins during a press and ends during/near a return to extension | **1 rep**; measurements on about 90% of frames | The middle cycle was detected. Boundary counting is not scored; this does not validate the exercise generally. |
| [Shoulder press, FitnessScape](https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm), 6.90 s | One complete middle cycle, with movements cut at the start/end | **0 reps**; measurements on about 90% of frames | Failed counting despite detecting the movement. Smoothed angles and endpoint dwell requirements miss the target crossing. Three frames also carry an asymmetry warning; its correctness was not independently established. |

MediaPipe returned a person on every sampled inference frame in these runs. That is **person detection**, not successful exercise analysis. No labeled incorrect-form dataset or coach-reviewed ground truth was used, so these tests cannot establish whether a correction is right or whether an exercise is safe.

## Reproducible bug fixed

The first real inference took approximately **2.3–2.5 seconds** on this test host. Previously the imported video was already playing while this synchronous initialization ran. The next inference jumped from roughly 0 s to more than 2 s, skipping the beginning of the set.

`dist/pose-coach.js` now seeks to the beginning and performs this warm-up while the clip is paused, including the CPU fallback, then starts playback. In the final traces the first post-warm-up frame is at approximately **0.005 s**. `dist/pose-analysis.js` now retains observed start-position evidence during its initial framing interval.

A browser regression simulates a slow first inference and verifies that the clip stays paused during warm-up and begins analysis near time zero. A unit regression checks a movement starting during calibration. These fixes prevent lost opening frames; they **do not solve the remaining counting failures**. The production angle targets and framing thresholds were not loosened to make these clips pass.

## Remaining work

*Update, 26 December 2026: repetition detection has been separated from form targets and measured on held-out videos. It is not in production; see [REP-COUNTING.md](REP-COUNTING.md).*

- Separate repetition detection from nominal form/range targets, and validate the resulting logic across held-out people, viewpoints and tempos.
- Make smoothing/dwell robust to inference speed and short endpoint pauses. Observed inference time after warm-up was roughly 100–175 ms per frame on this host.
- Validate each exercise profile on real clips before representing it as an accurate form check. The current 26 essential profiles are configured heuristics, not 26 validated classifiers.
- Evaluate corrections against labeled examples of both acceptable and incorrect movement. An overlay or a counter alone cannot establish correction accuracy.

## Local evidence

`artifacts/pose-real/` contains the downloaded originals, `sources.json`, manual observations, contact sheets, baseline/final JSON frame traces and app screenshots. These large media and diagnostic artifacts are ignored by Git and are not shipped with the application.

- `baseline-chrome-*.json`: original playback behavior.
- `fixed-chrome-*.json`: behavior after paused warm-up and calibration retention.
- `*-contact.jpg`: source frames used for visual review.
- `run-app.mjs`, `run-side.mjs`, `run-shoulder.mjs`: local audit runners; run with `node tests/browser/server.mjs` serving port 4187.

The three FitnessScape excerpts are distributed through Wikimedia Commons under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); the contact sheets are frame extractions for this review. The GitHub source repository identifies its clips as Pexels stock footage. They were used only for this local evaluation, not incorporated into the product or committed as reusable fixtures.
