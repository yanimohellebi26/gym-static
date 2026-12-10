# Local pose assets

`pose_landmarker_lite.task` is the unmodified Google MediaPipe Pose Landmarker Lite, float16, revision 1:

https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task

SHA-256: `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`

The model file is not versioned in Git. `scripts/pose-model.mjs` (`npm run models`, also called by `npm run build`, `npm run check` and the browser test server) downloads it once from the URL above and rejects any file whose SHA-256 differs. An existing, valid local copy is reused, so the model is not downloaded during every local build.

The pinned `@mediapipe/tasks-vision` 0.10.14 runtime is copied from npm to `build/vendor/mediapipe/` by `scripts/pose-assets.mjs`. Model and WASM requests remain on the app's origin. The service worker caches them on first use, separately from the app shell. Update `POSE_CACHE` in `dist/sw.js` and `POSE_MODEL_*` in `scripts/pose-model.mjs` when changing these assets.

MediaPipe source and license: https://github.com/google-ai-edge/mediapipe/tree/v0.10.14 (Apache 2.0; full license in `mediapipe-LICENSE.txt`).

API documentation: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker

MediaPipe predicts landmarks. The exercise rules in `pose-analysis.js` are separate heuristics; they are not a trained or clinically validated form classifier.
