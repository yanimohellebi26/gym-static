import { createPoseTracker, evaluatePoseFrame } from './domain.js';

const VISION_BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const VISION_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const POSE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const SKELETON_PAIRS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28]
];

let landmarkerPromise = null;
let activeSession = null;

async function getPoseLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await import(VISION_BUNDLE_URL);
      const fileset = await vision.FilesetResolver.forVisionTasks(VISION_WASM_URL);
      return vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_URL,
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });
    })().catch((err) => {
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

function speakFrench(text, tracker, force = false) {
  if (!text || !('speechSynthesis' in window)) return;
  const now = Date.now();
  const isRepNumber = /^\d+$/.test(text);
  if (!force && !isRepNumber && (now - tracker.lastVoiceTimestamp < 4200 || tracker.lastVoiceMessage === text)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'fr-FR';
    utter.rate = 1.1;
    window.speechSynthesis.speak(utter);
    tracker.lastVoiceTimestamp = now;
    tracker.lastVoiceMessage = text;
  } catch {}
}

function drawArrow(ctx, fromX, fromY, toX, toY, color, label, mirrored) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;

  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(20, Math.max(12, len * 0.32));
  const strokeColor = color === 'red' ? '#ff5a52' : '#c8f36b';
  const glowColor = color === 'red' ? 'rgba(255, 90, 82, 0.35)' : 'rgba(200, 243, 107, 0.35)';

  ctx.save();
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.save();
    if (mirrored) {
      ctx.translate(toX, toY);
      ctx.scale(-1, 1);
      ctx.translate(-toX, -toY);
    }
    ctx.font = '700 12px DM, Arial, sans-serif';
    const textWidth = ctx.measureText(label).width;
    const padX = 8;
    const boxW = textWidth + padX * 2;
    const boxH = 24;
    const bx = Math.max(8, Math.min(ctx.canvas.width - boxW - 8, toX - boxW / 2));
    const by = Math.max(8, Math.min(ctx.canvas.height - boxH - 8, toY - 30));

    ctx.fillStyle = color === 'red' ? 'rgba(42, 14, 14, 0.92)' : 'rgba(22, 31, 15, 0.92)';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = strokeColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + padX, by + boxH / 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawPoseOverlay(ctx, landmarks, evaluation, mirrored) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (!landmarks || !landmarks.length) return;

  ctx.save();
  if (mirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  // Base skeleton lines
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(241, 243, 233, 0.28)';
  for (const [a, b] of SKELETON_PAIRS) {
    const pa = landmarks[a], pb = landmarks[b];
    if (!pa || !pb || (pa.visibility ?? 1) < 0.3 || (pb.visibility ?? 1) < 0.3) continue;
    ctx.beginPath();
    ctx.moveTo(pa.x * w, pa.y * h);
    ctx.lineTo(pb.x * w, pb.y * h);
    ctx.stroke();
  }

  // Highlighted biomechanical segments (green = good alignment, red = fault)
  for (const seg of evaluation.segments || []) {
    const pa = landmarks[seg.a], pb = landmarks[seg.b];
    if (!pa || !pb) continue;
    ctx.lineWidth = seg.ok ? 6 : 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = seg.ok ? '#c8f36b' : '#ff5a52';
    ctx.beginPath();
    ctx.moveTo(pa.x * w, pa.y * h);
    ctx.lineTo(pb.x * w, pb.y * h);
    ctx.stroke();
  }

  // Joints
  for (const idx of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    const p = landmarks[idx];
    if (!p || (p.visibility ?? 1) < 0.3) continue;
    ctx.fillStyle = '#151912';
    ctx.strokeStyle = evaluation.status === 'bad' ? '#ff5a52' : '#c8f36b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Green & Red Correction Arrows
  for (const arrow of evaluation.arrows || []) {
    drawArrow(
      ctx,
      arrow.from.x * w,
      arrow.from.y * h,
      arrow.to.x * w,
      arrow.to.y * h,
      arrow.color,
      arrow.label,
      mirrored
    );
  }

  // Live joint angle pill
  if (evaluation.angleBadge) {
    const { x, y, angle, label } = evaluation.angleBadge;
    const px = x * w + 16;
    const py = y * h;
    ctx.save();
    if (mirrored) {
      ctx.translate(px, py);
      ctx.scale(-1, 1);
      ctx.translate(-px, -py);
    }
    const text = `${label} ${angle}°`;
    ctx.font = '700 12px DM, Arial, sans-serif';
    const tw = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(17, 19, 16, 0.88)';
    ctx.strokeStyle = '#c8f36b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py - 12, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f1f3e9';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px + 7, py);
    ctx.restore();
  }

  ctx.restore();
}

export function stopPoseCoach() {
  if (!activeSession) return;
  activeSession.running = false;
  if (activeSession.rafId) cancelAnimationFrame(activeSession.rafId);
  if (activeSession.stream) {
    activeSession.stream.getTracks().forEach((t) => t.stop());
  }
  if (activeSession.videoEl) {
    activeSession.videoEl.pause();
    activeSession.videoEl.srcObject = null;
    if (activeSession.objectUrl) URL.revokeObjectURL(activeSession.objectUrl);
  }
  try { window.speechSynthesis?.cancel(); } catch {}
  activeSession = null;
}

export async function startPoseCoach({
  exercise,
  videoEl,
  canvasEl,
  facingMode = 'user',
  videoFile = null,
  voiceEnabled = true,
  onUpdate,
  onError
}) {
  stopPoseCoach();

  const tracker = createPoseTracker(exercise);
  const session = {
    running: true,
    rafId: null,
    stream: null,
    videoEl,
    canvasEl,
    objectUrl: null,
    facingMode,
    mirrored: !videoFile && facingMode === 'user',
    voiceEnabled,
    tracker
  };
  activeSession = session;

  try {
    const landmarker = await getPoseLandmarker();
    if (!session.running) return null;

    if (videoFile) {
      session.objectUrl = URL.createObjectURL(videoFile);
      videoEl.srcObject = null;
      videoEl.src = session.objectUrl;
      videoEl.loop = true;
      videoEl.muted = true;
      await videoEl.play();
    } else {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      if (!session.running) {
        stream.getTracks().forEach((t) => t.stop());
        return null;
      }
      session.stream = stream;
      videoEl.srcObject = stream;
      videoEl.muted = true;
      await videoEl.play();
    }

    const ctx = canvasEl.getContext('2d');
    let lastVideoTime = -1;

    const loop = () => {
      if (!session.running) return;
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        if (canvasEl.width !== videoEl.videoWidth || canvasEl.height !== videoEl.videoHeight) {
          canvasEl.width = videoEl.videoWidth;
          canvasEl.height = videoEl.videoHeight;
        }
        if (videoEl.currentTime !== lastVideoTime) {
          lastVideoTime = videoEl.currentTime;
          const result = landmarker.detectForVideo(videoEl, performance.now());
          const landmarks = result?.landmarks?.[0] || null;
          const evaluation = evaluatePoseFrame(landmarks, tracker);
          drawPoseOverlay(ctx, landmarks, evaluation, session.mirrored);
          if (session.voiceEnabled && evaluation.voiceAlert) {
            speakFrench(evaluation.voiceAlert, tracker);
          }
          onUpdate?.(evaluation);
        }
      }
      session.rafId = requestAnimationFrame(loop);
    };

    session.rafId = requestAnimationFrame(loop);
    return session;
  } catch (err) {
    stopPoseCoach();
    onError?.(err);
    return null;
  }
}

export function setPoseCoachVoice(enabled) {
  if (activeSession) activeSession.voiceEnabled = enabled;
}

export function resetPoseCoachCounter() {
  if (activeSession?.tracker) {
    activeSession.tracker.reps = 0;
    activeSession.tracker.phase = 'ready';
    activeSession.tracker.formScoreSum = 0;
    activeSession.tracker.formSamples = 0;
  }
}
