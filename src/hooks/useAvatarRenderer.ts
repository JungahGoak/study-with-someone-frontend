import { useEffect, useRef } from "react";
import {
  FaceLandmarker,
  PoseLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

interface AvatarRendererOptions {
  stream: MediaStream | null | undefined;
  enabled: boolean;
}

const DETECT_INTERVAL = 50;

export function useAvatarRenderer({ stream, enabled }: AvatarRendererOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceRef = useRef<FaceLandmarker | null>(null);
  const poseRef = useRef<PoseLandmarker | null>(null);
  const animRef = useRef<number | null>(null);

  const lastDetectRef = useRef(0);
  const faceLandmarksRef = useRef<any>(null);
  const poseLandmarksRef = useRef<any>(null);

  const glassesImg = useRef<HTMLImageElement | null>(null);
  const bodyImg    = useRef<HTMLImageElement | null>(null);
  const sleeveImg  = useRef<HTMLImageElement | null>(null);

  const smoothedGlasses = useRef({ x: 0, y: 0, angle: 0, w: 0, h: 0, ready: false });
  const smoothedBody    = useRef({ x: 0, y: 0, angle: 0, w: 0, h: 0, ready: false });

  // ─────────────────────────────
  // 모델 초기화
  // ─────────────────────────────
  useEffect(() => {
    if (!enabled) return;

    glassesImg.current = new Image();
    glassesImg.current.src = "/sunglasses.png";

    bodyImg.current = new Image();
    bodyImg.current.src = "/bodyFilter.png";

    sleeveImg.current = new Image();
    sleeveImg.current.src = "/sleeve.png";

    let alive = true;

    (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );
      if (!alive) return;

      faceRef.current = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numFaces: 1,
      });
      if (!alive) return;

      poseRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });
    })();

    return () => {
      alive = false;
      faceRef.current?.close();
      faceRef.current = null;
      poseRef.current?.close();
      poseRef.current = null;
      faceLandmarksRef.current = null;
      poseLandmarksRef.current = null;
      smoothedGlasses.current.ready = false;
      smoothedBody.current.ready = false;
    };
  }, [enabled]);

  // ─────────────────────────────
  // 렌더 루프
  // ─────────────────────────────
  useEffect(() => {
    if (!enabled || !stream || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.play();

    const render = () => {
      if (!video.videoWidth) {
        animRef.current = requestAnimationFrame(render);
        return;
      }

      const W = video.videoWidth;
      const H = video.videoHeight;

      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }

      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(video, 0, 0, W, H);

      const now = performance.now();

      if (now - lastDetectRef.current > DETECT_INTERVAL) {
        lastDetectRef.current = now;

        faceLandmarksRef.current =
          faceRef.current?.detectForVideo(video, now).faceLandmarks?.[0] || null;

        poseLandmarksRef.current =
          poseRef.current?.detectForVideo(video, now).landmarks?.[0] || null;
      }

      // ───────── 교복 렌더 (선글라스보다 먼저 → 얼굴 뒤에) ─────────
      if (poseLandmarksRef.current && bodyImg.current?.complete) {
        const lms = poseLandmarksRef.current;

        const lShoulder = lms[11];
        const rShoulder = lms[12];
        const lHip      = lms[23];
        const rHip      = lms[24];

        const sx1 = lShoulder.x * W;
        const sy1 = lShoulder.y * H;
        const sx2 = rShoulder.x * W;
        const sy2 = rShoulder.y * H;

        const shoulderDist = Math.hypot(sx2 - sx1, sy2 - sy1);
        const angle = Math.atan2(sy2 - sy1, sx2 - sx1);

        // 어깨·골반 중심점
        const shoulderCX = (sx1 + sx2) / 2;
        const shoulderCY = (sy1 + sy2) / 2;
        const hipCY = ((lHip.y + rHip.y) / 2) * H;

        const torsoHeight = hipCY - shoulderCY;

        // 교복은 어깨 위(목)부터 골반 아래까지 커버
        const targetW = shoulderDist * 3.0;
        const targetH = torsoHeight * 1.5;
        const targetX = shoulderCX;
        const targetY = shoulderCY + torsoHeight * 0.35; // 중심을 몸통 중간으로

        const ALPHA = 0.3;
        const sb = smoothedBody.current;
        if (!sb.ready) {
          sb.x = targetX; sb.y = targetY; sb.angle = angle;
          sb.w = targetW; sb.h = targetH; sb.ready = true;
        } else {
          sb.x += ALPHA * (targetX - sb.x);
          sb.y += ALPHA * (targetY - sb.y);
          sb.w += ALPHA * (targetW - sb.w);
          sb.h += ALPHA * (targetH - sb.h);
          let da = angle - sb.angle;
          if (da > Math.PI)  da -= 2 * Math.PI;
          if (da < -Math.PI) da += 2 * Math.PI;
          sb.angle += ALPHA * da;
        }

        ctx.save();
        ctx.translate(sb.x, sb.y);
        ctx.rotate(sb.angle);
        ctx.scale(1, -1); // 상하 반전
        ctx.drawImage(bodyImg.current, -sb.w / 2, -sb.h / 2, sb.w, sb.h);
        ctx.restore();

        // ───────── 소매 렌더 ─────────
        if (sleeveImg.current?.complete && sleeveImg.current.naturalWidth > 0) {
          drawSleeve(ctx, lms, W, H, sleeveImg.current);
        }
      }

      // ───────── 선글라스 렌더 ─────────
      if (faceLandmarksRef.current && glassesImg.current?.complete) {
        const lms = faceLandmarksRef.current;

        const leftOuter  = lms[33];
        const leftInner  = lms[133];
        const rightInner = lms[362];
        const rightOuter = lms[263];

        const x1 = leftOuter.x * W;
        const x2 = rightOuter.x * W;
        const dx = x2 - x1;
        const dy = rightOuter.y * H - leftOuter.y * H;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        const rawCX = (leftOuter.x + leftInner.x + rightInner.x + rightOuter.x) / 4 * W;
        const rawCY = (leftOuter.y + leftInner.y + rightInner.y + rightOuter.y) / 4 * H;
        const offsetY = distance * 0.1 * Math.cos(angle);

        const targetX = rawCX;
        const targetY = rawCY + offsetY;
        const targetW = distance * 2.2;
        const targetH = targetW * 0.45;

        const ALPHA = 0.35;
        const sg = smoothedGlasses.current;
        if (!sg.ready) {
          sg.x = targetX; sg.y = targetY; sg.angle = angle;
          sg.w = targetW; sg.h = targetH; sg.ready = true;
        } else {
          sg.x += ALPHA * (targetX - sg.x);
          sg.y += ALPHA * (targetY - sg.y);
          sg.w += ALPHA * (targetW - sg.w);
          sg.h += ALPHA * (targetH - sg.h);
          let da = angle - sg.angle;
          if (da > Math.PI)  da -= 2 * Math.PI;
          if (da < -Math.PI) da += 2 * Math.PI;
          sg.angle += ALPHA * da;
        }

        ctx.save();
        ctx.translate(sg.x, sg.y);
        ctx.rotate(sg.angle);
        ctx.drawImage(glassesImg.current, -sg.w / 2, -sg.h / 2, sg.w, sg.h);
        ctx.restore();
      }

      animRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      video.pause();
      video.srcObject = null;
    };
  }, [enabled, stream]);

  return canvasRef;
}

// ─────────────────────────────
// 소매 렌더 헬퍼
// sleeve.png: 가로로 긴 소매 이미지 (왼쪽=어깨, 오른쪽=손목 방향)
// ─────────────────────────────
function drawSleeve(
  ctx: CanvasRenderingContext2D,
  lms: any[],
  W: number,
  H: number,
  img: HTMLImageElement,
) {
  const segments = [
    // [시작 랜드마크, 끝 랜드마크, 오른팔 여부]
    [lms[12], lms[14], true],  // 오른 어깨 → 오른 팔꿈치
    [lms[14], lms[16], true],  // 오른 팔꿈치 → 오른 손목
    [lms[11], lms[13], false], // 왼 어깨 → 왼 팔꿈치
    [lms[13], lms[15], false], // 왼 팔꿈치 → 왼 손목
  ] as const;

  for (const [start, end, isRight] of segments) {
    const x1 = start.x * W;
    const y1 = start.y * H;
    const x2 = end.x * W;
    const y2 = end.y * H;

    const len = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const sleeveH = len * 0.7; // 소매 두께

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    if (!isRight) ctx.scale(1, -1); // 왼팔은 소매를 위아래 반전해서 대칭
    ctx.drawImage(img, -len / 2, -sleeveH / 2, len, sleeveH);
    ctx.restore();
  }
}