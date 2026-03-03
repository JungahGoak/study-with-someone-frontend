import { useEffect, useRef } from "react";
import {
  FaceLandmarker,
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
  const animRef = useRef<number | null>(null);

  const lastDetectRef = useRef(0);
  const faceLandmarksRef = useRef<any>(null);

  const glassesImg = useRef<HTMLImageElement | null>(null);
  const smoothed = useRef({ x: 0, y: 0, angle: 0, w: 0, h: 0, ready: false });

  // ─────────────────────────────
  // 모델 초기화
  // ─────────────────────────────
  useEffect(() => {
    if (!enabled) return;

    glassesImg.current = new Image();
    glassesImg.current.src = "/sunglasses.png"; // public 폴더에 위치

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
    })();

    return () => {
      alive = false;
      faceRef.current?.close();
      faceRef.current = null;
      faceLandmarksRef.current = null;
      smoothed.current.ready = false;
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
      }

      // ───────── 선글라스 렌더 ─────────
      if (faceLandmarksRef.current && glassesImg.current?.complete) {
        const lms = faceLandmarksRef.current;

        // 눈 바깥 + 안쪽 코너로 더 정확한 중심 계산
        const leftOuter  = lms[33];   // 왼쪽 눈 바깥
        const leftInner  = lms[133];  // 왼쪽 눈 안쪽
        const rightInner = lms[362];  // 오른쪽 눈 안쪽
        const rightOuter = lms[263];  // 오른쪽 눈 바깥

        const x1 = leftOuter.x * W;
        const y1 = leftOuter.y * H;
        const x2 = rightOuter.x * W;
        const y2 = rightOuter.y * H;

        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        // 눈 4점 평균 → 더 안정적인 중심
        const rawCX = (leftOuter.x + leftInner.x + rightInner.x + rightOuter.x) / 4 * W;
        const rawCY = (leftOuter.y + leftInner.y + rightInner.y + rightOuter.y) / 4 * H;

        // 눈 간격의 10% 아래로 내려서 코 브릿지에 맞춤
        const offsetY = distance * 0.1 * Math.cos(angle);
        const targetX = rawCX;
        const targetY = rawCY + offsetY;

        const targetW = distance * 2.2;
        const targetH = targetW * 0.45;

        // EMA 스무딩 (ALPHA가 낮을수록 부드럽지만 느림)
        const ALPHA = 0.35;
        const s = smoothed.current;
        if (!s.ready) {
          s.x = targetX; s.y = targetY; s.angle = angle;
          s.w = targetW; s.h = targetH; s.ready = true;
        } else {
          s.x     += ALPHA * (targetX - s.x);
          s.y     += ALPHA * (targetY - s.y);
          s.w     += ALPHA * (targetW - s.w);
          s.h     += ALPHA * (targetH - s.h);
          // 각도 스무딩: 180도 경계 처리
          let da = angle - s.angle;
          if (da > Math.PI)  da -= 2 * Math.PI;
          if (da < -Math.PI) da += 2 * Math.PI;
          s.angle += ALPHA * da;
        }

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.drawImage(glassesImg.current, -s.w / 2, -s.h / 2, s.w, s.h);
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