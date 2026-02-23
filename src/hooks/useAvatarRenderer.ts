import { useEffect, useRef } from "react";
import {
  FaceLandmarker,
  ImageSegmenter,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

interface AvatarRendererOptions {
  stream: MediaStream | null | undefined;
  enabled: boolean;
}

// ── Tuning ────────────────────────────────────────────────────────────────
const FACE_LERP      = 0.35;  // expression smoothing (0=frozen, 1=instant)
const MASK_LERP      = 0.50;  // temporal mask blend  (lower = smoother/more lag)
const PERSON_THR     = 0.45;  // person/background confidence split
const OUTLINE_RADIUS = 2;     // outline ring width in mask-px (~5-6 canvas-px)

// ─── Face expression state ─────────────────────────────────────────────

interface FaceState {
  eyeBlinkLeft:   number;
  eyeBlinkRight:  number;
  eyeWideLeft:    number;
  eyeWideRight:   number;
  eyeSquintLeft:  number;
  eyeSquintRight: number;
  browUpLeft:     number;
  browUpRight:    number;
  browDownLeft:   number;
  browDownRight:  number;
  jawOpen:        number;
  mouthSmile:     number;
  mouthFrown:     number;
  mouthPucker:    number;
  cheekPuff:      number;
  faceSize:       number;
}

const DEFAULT_FACE: FaceState = {
  eyeBlinkLeft: 0,  eyeBlinkRight: 0,
  eyeWideLeft: 0,   eyeWideRight: 0,
  eyeSquintLeft: 0, eyeSquintRight: 0,
  browUpLeft: 0,    browUpRight: 0,
  browDownLeft: 0,  browDownRight: 0,
  jawOpen: 0,       mouthSmile: 0,
  mouthFrown: 0,    mouthPucker: 0,
  cheekPuff: 0,     faceSize: 0.25,
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerpFace(cur: FaceState, tgt: FaceState, t: number): FaceState {
  return {
    eyeBlinkLeft:   lerp(cur.eyeBlinkLeft,   tgt.eyeBlinkLeft,   t),
    eyeBlinkRight:  lerp(cur.eyeBlinkRight,  tgt.eyeBlinkRight,  t),
    eyeWideLeft:    lerp(cur.eyeWideLeft,    tgt.eyeWideLeft,    t),
    eyeWideRight:   lerp(cur.eyeWideRight,   tgt.eyeWideRight,   t),
    eyeSquintLeft:  lerp(cur.eyeSquintLeft,  tgt.eyeSquintLeft,  t),
    eyeSquintRight: lerp(cur.eyeSquintRight, tgt.eyeSquintRight, t),
    browUpLeft:     lerp(cur.browUpLeft,     tgt.browUpLeft,     t),
    browUpRight:    lerp(cur.browUpRight,    tgt.browUpRight,    t),
    browDownLeft:   lerp(cur.browDownLeft,   tgt.browDownLeft,   t),
    browDownRight:  lerp(cur.browDownRight,  tgt.browDownRight,  t),
    jawOpen:        lerp(cur.jawOpen,        tgt.jawOpen,        t),
    mouthSmile:     lerp(cur.mouthSmile,     tgt.mouthSmile,     t),
    mouthFrown:     lerp(cur.mouthFrown,     tgt.mouthFrown,     t),
    mouthPucker:    lerp(cur.mouthPucker,    tgt.mouthPucker,    t),
    cheekPuff:      lerp(cur.cheekPuff,      tgt.cheekPuff,      t),
    faceSize:       lerp(cur.faceSize,       tgt.faceSize,       t),
  };
}

// ─── Hook ──────────────────────────────────────────────────────────────

export function useAvatarRenderer({ stream, enabled }: AvatarRendererOptions) {
  const canvasRef       = useRef<HTMLCanvasElement>(null);
  const videoRef        = useRef<HTMLVideoElement | null>(null);
  const landmarkerRef   = useRef<FaceLandmarker | null>(null);
  const segmenterRef    = useRef<ImageSegmenter | null>(null);
  const animFrameRef    = useRef<number | null>(null);
  const faceRef         = useRef<FaceState>({ ...DEFAULT_FACE });
  const maskRef         = useRef<Float32Array | null>(null);
  const maskSizeRef     = useRef({ w: 0, h: 0 });
  const rawLandmarksRef = useRef<Array<{ x: number; y: number; z: number }> | null>(null);
  // outline = pre-computed edge pixels in mask space (1 = draw white outline)
  const outlineMaskRef  = useRef<Uint8Array | null>(null);
  // previous smoothed mask for temporal blending
  const prevMaskRef     = useRef<Float32Array | null>(null);

  // ── Initialize models ──
  useEffect(() => {
    if (!enabled) return;
    let alive = true;

    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        if (!alive) return;

        const lm = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
        if (!alive) { lm.close(); return; }
        landmarkerRef.current = lm;

        const seg = await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
        if (!alive) { seg.close(); return; }
        segmenterRef.current = seg;
      } catch (e) {
        console.error("Failed to init avatar models:", e);
      }
    })();

    return () => {
      alive = false;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      segmenterRef.current?.close();
      segmenterRef.current = null;
    };
  }, [enabled]);

  // ── Render loop ──
  useEffect(() => {
    if (!enabled || !stream || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.play();
    videoRef.current = video;

    let lastDetect = 0;
    const detectInterval = 66;

    const render = () => {
      if (!video.readyState || video.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const W = canvas.width;
      const H = canvas.height;
      const now = performance.now();

      // Step 1: raw video
      ctx.drawImage(video, 0, 0, W, H);

      const shouldDetect =
        now - lastDetect > detectInterval &&
        !!landmarkerRef.current &&
        !!segmenterRef.current;

      if (shouldDetect) {
        lastDetect = now;
        try {
          // Face landmarks + blendshapes
          const fr = landmarkerRef.current!.detectForVideo(video, now);
          if (fr.faceLandmarks?.[0]) {
            const lms = fr.faceLandmarks[0];
            rawLandmarksRef.current = lms as Array<{ x: number; y: number; z: number }>;

            let mnX = 1, mxX = 0;
            for (const p of lms) {
              if (p.x < mnX) mnX = p.x;
              if (p.x > mxX) mxX = p.x;
            }

            const tgt: FaceState = { ...DEFAULT_FACE };
            tgt.faceSize = mxX - mnX;

            const bs = fr.faceBlendshapes?.[0]?.categories;
            if (bs) {
              const g = (n: string) => bs.find((b) => b.categoryName === n)?.score ?? 0;
              tgt.eyeBlinkLeft   = g("eyeBlinkLeft");
              tgt.eyeBlinkRight  = g("eyeBlinkRight");
              tgt.eyeWideLeft    = g("eyeWideLeft");
              tgt.eyeWideRight   = g("eyeWideRight");
              tgt.eyeSquintLeft  = g("eyeSquintLeft");
              tgt.eyeSquintRight = g("eyeSquintRight");
              tgt.browUpLeft     = Math.max(g("browOuterUpLeft"),  g("browInnerUp"));
              tgt.browUpRight    = Math.max(g("browOuterUpRight"), g("browInnerUp"));
              tgt.browDownLeft   = g("browDownLeft");
              tgt.browDownRight  = g("browDownRight");
              tgt.jawOpen        = g("jawOpen");
              tgt.mouthSmile     = (g("mouthSmileLeft") + g("mouthSmileRight")) / 2;
              tgt.mouthFrown     = (g("mouthFrownLeft") + g("mouthFrownRight")) / 2;
              tgt.mouthPucker    = g("mouthPucker");
              tgt.cheekPuff      = g("cheekPuff");
            }
            faceRef.current = lerpFace(faceRef.current, tgt, FACE_LERP);
          }

          // Segmentation mask
          const sr = segmenterRef.current!.segmentForVideo(video, now);
          if (sr.confidenceMasks?.[0]) {
            const mask   = sr.confidenceMasks[0];
            const mW     = mask.width;
            const mH     = mask.height;
            const raw    = mask.getAsFloat32Array();

            // ── Temporal smoothing: blend with previous frame ──
            // Reduces flickering at edges → perceived accuracy improves
            const smoothed = new Float32Array(raw.length);
            const prev     = prevMaskRef.current;
            if (prev && prev.length === raw.length) {
              for (let i = 0; i < raw.length; i++) {
                smoothed[i] = prev[i] * (1 - MASK_LERP) + raw[i] * MASK_LERP;
              }
            } else {
              smoothed.set(raw);
            }
            prevMaskRef.current   = smoothed;
            maskRef.current       = smoothed;
            maskSizeRef.current   = { w: mW, h: mH };
            sr.confidenceMasks[0].close();

            // ── Pre-compute outline mask (dilate by OUTLINE_RADIUS in mask space) ──
            // Non-person pixels within OUTLINE_RADIUS of a person pixel → white ring
            const edge = new Uint8Array(mW * mH);
            for (let my = 0; my < mH; my++) {
              for (let mx = 0; mx < mW; mx++) {
                if (smoothed[my * mW + mx] > PERSON_THR) continue; // skip interior
                // check neighbours within OUTLINE_R
                outer: for (let dy = -OUTLINE_RADIUS; dy <= OUTLINE_RADIUS; dy++) {
                  for (let dx = -OUTLINE_RADIUS; dx <= OUTLINE_RADIUS; dx++) {
                    const ny = Math.max(0, Math.min(mH - 1, my + dy));
                    const nx = Math.max(0, Math.min(mW - 1, mx + dx));
                    if (smoothed[ny * mW + nx] > PERSON_THR) {
                      edge[my * mW + mx] = 1;
                      break outer;
                    }
                  }
                }
              }
            }
            outlineMaskRef.current = edge;
          }
        } catch { /* silent */ }
      }

      // Step 2: black silhouette + white outline
      if (maskRef.current) {
        const imgData = ctx.getImageData(0, 0, W, H);
        const px      = imgData.data;
        const { w: mW, h: mH } = maskSizeRef.current;
        const mask    = maskRef.current;
        const outline = outlineMaskRef.current;

        for (let y = 0; y < H; y++) {
          const mY = Math.min(Math.floor((y / H) * mH), mH - 1);
          for (let x = 0; x < W; x++) {
            const mX  = Math.min(Math.floor((x / W) * mW), mW - 1);
            const idx = (y * W + x) * 4;
            const c   = mask[mY * mW + mX];

            if (c > PERSON_THR) {
              // ── Interior: ramp to pure black (threshold → threshold+0.2) ──
              const blend = Math.min((c - PERSON_THR) / 0.2, 1);
              px[idx]     = Math.round(px[idx]     * (1 - blend));
              px[idx + 1] = Math.round(px[idx + 1] * (1 - blend));
              px[idx + 2] = Math.round(px[idx + 2] * (1 - blend));
            } else if (outline?.[mY * mW + mX]) {
              // ── Outline ring: solid white ──
              px[idx]     = 255;
              px[idx + 1] = 255;
              px[idx + 2] = 255;
              px[idx + 3] = 255;
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      // Step 3: eyes, nose, mouth
      if (rawLandmarksRef.current) {
        drawFaceFeatures(ctx, W, H, rawLandmarksRef.current, faceRef.current);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    video.addEventListener("loadeddata", render);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      video.pause();
      video.srcObject = null;
      videoRef.current = null;
    };
  }, [enabled, stream]);

  return canvasRef;
}

// ─── Face feature overlay ──────────────────────────────────────────────
//
// Landmark reference (MediaPipe 478-point):
//   Left-side eye  (viewer's left):  outer=33,  inner=133, top=159, bot=145
//   Right-side eye (viewer's right): outer=362, inner=263, top=386, bot=374
//   Left-side brow:  inner=55,  peak=105, outer=46
//   Right-side brow: inner=285, peak=334, outer=276
//   Nose tip=4, left ala=102, right ala=331, sub-tip=2
//   Mouth: L-corner=61, R-corner=291, upper-inner=13, lower-inner=14
//   Left cheek≈116,  right cheek≈345

function drawFaceFeatures(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  lms: Array<{ x: number; y: number; z: number }>,
  face: FaceState
) {
  if (lms.length < 468) return;

  const p = (i: number) => ({ x: lms[i].x * W, y: lms[i].y * H });
  const sw = Math.max(face.faceSize * W * 0.04, 2);  // base stroke ~ 4% face width

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // ─── Eyebrows ───────────────────────────────────────────────────────
  //  angry:  inner corners drop while outer stays → V shape
  //  raised: whole brow lifts

  const drawBrow = (
    inner: { x: number; y: number },
    peak:  { x: number; y: number },
    outer: { x: number; y: number },
    browUp: number,
    browDown: number
  ) => {
    const upShift   = browUp   * sw * 3.5;
    const downShift = browDown * sw * 1.5;
    // inner corner pulls down on browDown (angry V)
    const innerDY = -upShift + downShift * 2.5;
    const peakDY  = -upShift + downShift * 0.8;
    const outerDY = -upShift - downShift * 0.3;

    ctx.beginPath();
    ctx.moveTo(inner.x, inner.y + innerDY);
    ctx.quadraticCurveTo(
      peak.x,  peak.y  + peakDY,
      outer.x, outer.y + outerDY
    );
    ctx.strokeStyle = "white";
    ctx.lineWidth = sw * 1.15;
    ctx.stroke();
  };

  // Left-side brow (above landmarks 33-area)
  drawBrow(p(55), p(105), p(46), face.browUpLeft, face.browDownLeft);
  // Right-side brow (above landmarks 362-area)
  drawBrow(p(285), p(334), p(276), face.browUpRight, face.browDownRight);

  // ─── Eyes ────────────────────────────────────────────────────────────

  const drawEye = (
    cx: number, cy: number,
    rxBase: number, ryBase: number,
    blink: number, wide: number, squint: number
  ) => {
    // wide opens, squint compresses vertical
    const ry = ryBase * (1 + wide * 0.55 - squint * 0.45);

    if (blink > 0.5) {
      // Closed: downward arc
      ctx.beginPath();
      ctx.moveTo(cx - rxBase, cy);
      ctx.quadraticCurveTo(cx, cy + ry * 0.7, cx + rxBase, cy);
      ctx.strokeStyle = "white";
      ctx.lineWidth = sw * 0.9;
      ctx.stroke();
    } else {
      // Sclera (white)
      ctx.beginPath();
      ctx.ellipse(cx, cy, rxBase, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "white";
      ctx.fill();
      // Pupil
      ctx.beginPath();
      ctx.ellipse(cx, cy, rxBase * 0.56, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#111";
      ctx.fill();
      // Shine
      ctx.beginPath();
      ctx.arc(cx - rxBase * 0.2, cy - ry * 0.28, rxBase * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = "white";
      ctx.fill();
    }
  };

  // Left-side eye
  const leL = p(33), leR = p(133), leT = p(159), leB = p(145);
  drawEye(
    (leL.x + leR.x) / 2, (leT.y + leB.y) / 2,
    Math.max(Math.abs(leR.x - leL.x) * 0.42, sw),
    Math.max(Math.abs(leB.y - leT.y) * 0.65, sw * 0.5),
    face.eyeBlinkLeft, face.eyeWideLeft, face.eyeSquintLeft
  );

  // Right-side eye
  const reL = p(362), reR = p(263), reT = p(386), reB = p(374);
  drawEye(
    (reL.x + reR.x) / 2, (reT.y + reB.y) / 2,
    Math.max(Math.abs(reR.x - reL.x) * 0.42, sw),
    Math.max(Math.abs(reB.y - reT.y) * 0.65, sw * 0.5),
    face.eyeBlinkRight, face.eyeWideRight, face.eyeSquintRight
  );

  // ─── Nose ────────────────────────────────────────────────────────────
  //  two small nostril arcs + connecting bridge curve

  const nTip  = p(4);    // nose tip
  const nLA   = p(102);  // left ala (side of nostril)
  const nRA   = p(331);  // right ala
  const noseW = Math.abs(nRA.x - nLA.x);
  const nr    = noseW * 0.28;   // nostril arc radius

  ctx.strokeStyle = "white";
  ctx.lineWidth = sw * 0.75;

  // Left nostril arc (bottom semicircle)
  ctx.beginPath();
  ctx.arc(nLA.x + nr * 0.25, nLA.y + nr * 0.1, nr, Math.PI, 0, false);
  ctx.stroke();

  // Right nostril arc (bottom semicircle)
  ctx.beginPath();
  ctx.arc(nRA.x - nr * 0.25, nRA.y + nr * 0.1, nr, Math.PI, 0, false);
  ctx.stroke();

  // Bridge: connect tops of the two nostrils through tip
  ctx.beginPath();
  ctx.moveTo(nLA.x + nr * 0.25 - nr, nLA.y + nr * 0.1);  // top of left arc
  ctx.quadraticCurveTo(nTip.x, nTip.y - nr * 0.5, nRA.x - nr * 0.25 + nr, nRA.y + nr * 0.1);
  ctx.stroke();

  // ─── Mouth ──────────────────────────────────────────────────────────

  const ml    = p(61),  mr   = p(291);
  const mu    = p(13),  mb   = p(14);
  const mCX   = (ml.x + mr.x) / 2;
  const mRX   = Math.max(Math.abs(mr.x - ml.x) / 2, sw);
  const mRY   = Math.max(Math.abs(mb.y - mu.y) / 2, sw * 0.5);
  const mMidY = (mu.y + mb.y) / 2;

  // Priority: jawOpen > pucker > smile > frown > neutral
  if (face.jawOpen > 0.25) {
    // Open mouth: white oval
    ctx.beginPath();
    ctx.ellipse(mCX, mMidY, mRX, mRY * (1 + face.jawOpen * 2.8), 0, 0, Math.PI * 2);
    ctx.fillStyle = "white";
    ctx.fill();
    // Teeth hint: thin horizontal line
    ctx.beginPath();
    ctx.moveTo(mCX - mRX * 0.7, mMidY);
    ctx.lineTo(mCX + mRX * 0.7, mMidY);
    ctx.strokeStyle = "#aaa";
    ctx.lineWidth = sw * 0.4;
    ctx.stroke();
  } else if (face.mouthPucker > 0.35) {
    // Pucker / kiss: small tight circle
    const pr = mRX * (0.55 - face.mouthPucker * 0.25);
    ctx.beginPath();
    ctx.arc(mCX, mMidY, Math.max(pr, sw * 0.8), 0, Math.PI * 2);
    ctx.strokeStyle = "white";
    ctx.lineWidth = sw;
    ctx.stroke();
  } else if (face.mouthSmile > 0.3) {
    // Smile: arc curving downward
    const depth = mRX * face.mouthSmile * 0.65;
    ctx.beginPath();
    ctx.moveTo(ml.x, ml.y);
    ctx.quadraticCurveTo(mCX, ml.y + depth, mr.x, mr.y);
    ctx.strokeStyle = "white";
    ctx.lineWidth = sw;
    ctx.stroke();
    // Corner dimples
    ctx.beginPath();
    ctx.arc(ml.x, ml.y, sw * 0.45, 0, Math.PI * 2);
    ctx.arc(mr.x, mr.y, sw * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "white";
    ctx.fill();
  } else if (face.mouthFrown > 0.3) {
    // Frown: arc curving upward
    const depth = mRX * face.mouthFrown * 0.55;
    ctx.beginPath();
    ctx.moveTo(ml.x, ml.y);
    ctx.quadraticCurveTo(mCX, ml.y - depth, mr.x, mr.y);
    ctx.strokeStyle = "white";
    ctx.lineWidth = sw;
    ctx.stroke();
  } else {
    // Neutral: straight line
    ctx.beginPath();
    ctx.moveTo(ml.x, ml.y);
    ctx.lineTo(mr.x, mr.y);
    ctx.strokeStyle = "white";
    ctx.lineWidth = sw;
    ctx.stroke();
  }

  // ─── Cheek blush ────────────────────────────────────────────────────
  //  shows on strong smile OR cheekPuff

  const blushAmt = Math.max(
    (face.mouthSmile - 0.45) * 1.5,
    face.cheekPuff * 0.8
  );
  if (blushAmt > 0) {
    const alpha = Math.min(blushAmt * 0.55, 0.45);
    const br    = face.faceSize * W * 0.12;   // blush circle radius
    const lCheek = p(116);
    const rCheek = p(345);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ff9eb5";
    ctx.beginPath();
    ctx.arc(lCheek.x, lCheek.y, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rCheek.x, rCheek.y, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
