import { useEffect, useRef } from "react";
import {
  FaceLandmarker,
  PoseLandmarker,
  HandLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

interface AvatarRendererOptions {
  stream: MediaStream | null | undefined;
  enabled: boolean;
}

const DETECT_INTERVAL = 50; // ms (성능 최적화)

export function useAvatarRenderer({ stream, enabled }: AvatarRendererOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceRef = useRef<FaceLandmarker | null>(null);
  const poseRef = useRef<PoseLandmarker | null>(null);
  const handRef = useRef<HandLandmarker | null>(null);
  const animRef = useRef<number | null>(null);

  const lastDetectRef = useRef(0);

  const faceLandmarksRef = useRef<any>(null);
  const poseLandmarksRef = useRef<any>(null);
  const handLandmarksRef = useRef<any[]>([]);

  // ─────────────────────────────
  // 모델 초기화
  // ─────────────────────────────
  useEffect(() => {
    if (!enabled) return;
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

      poseRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });

      handRef.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 2,
      });
    })();

    return () => {
      faceRef.current?.close();
      poseRef.current?.close();
      handRef.current?.close();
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

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const W = canvas.width;
      const H = canvas.height;
      const now = performance.now();

      ctx.drawImage(video, 0, 0, W, H);

      // ───── 감지는 interval 기반 ─────
      if (now - lastDetectRef.current > DETECT_INTERVAL) {
        lastDetectRef.current = now;

        faceLandmarksRef.current =
          faceRef.current?.detectForVideo(video, now).faceLandmarks?.[0] || null;

        poseLandmarksRef.current =
          poseRef.current?.detectForVideo(video, now).landmarks?.[0] || null;

        handLandmarksRef.current =
          handRef.current?.detectForVideo(video, now).landmarks || [];
      }

      // ───── 그리기 ─────
      if (poseLandmarksRef.current)
        drawPose(ctx, W, H, poseLandmarksRef.current);

      if (handLandmarksRef.current.length)
        handLandmarksRef.current.forEach((hand) =>
          drawHand(ctx, W, H, hand)
        );

      if (faceLandmarksRef.current)
        drawFaceMesh(ctx, W, H, faceLandmarksRef.current);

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
// POSE 스켈레톤
// ─────────────────────────────
const POSE_CONNECTIONS = [
  [11, 13], [13, 15],
  [12, 14], [14, 16],
  [11, 12],
  [23, 24],
  [11, 23], [12, 24],
  [23, 25], [25, 27],
  [24, 26], [26, 28],
];

function drawPose(ctx: CanvasRenderingContext2D, W: number, H: number, lms: any[]) {
  ctx.strokeStyle = "cyan";
  ctx.lineWidth = 3;

  POSE_CONNECTIONS.forEach(([a, b]) => {
    const p1 = lms[a];
    const p2 = lms[b];
    if (!p1 || !p2) return;

    ctx.beginPath();
    ctx.moveTo(p1.x * W, p1.y * H);
    ctx.lineTo(p2.x * W, p2.y * H);
    ctx.stroke();
  });
}

// ─────────────────────────────
// HAND 스켈레톤
// ─────────────────────────────
const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],
];

function drawHand(ctx: CanvasRenderingContext2D, W: number, H: number, lms: any[]) {
  ctx.strokeStyle = "yellow";
  ctx.lineWidth = 2;

  HAND_CONNECTIONS.forEach(([a, b]) => {
    const p1 = lms[a];
    const p2 = lms[b];
    if (!p1 || !p2) return;

    ctx.beginPath();
    ctx.moveTo(p1.x * W, p1.y * H);
    ctx.lineTo(p2.x * W, p2.y * H);
    ctx.stroke();
  });
}

// ─────────────────────────────
// FACE 메쉬 (점 + 간단 연결)
// ─────────────────────────────
function drawFaceMesh(ctx: CanvasRenderingContext2D, W: number, H: number, lms: any[]) {
  ctx.fillStyle = "lime";

  lms.forEach((lm) => {
    ctx.beginPath();
    ctx.arc(lm.x * W, lm.y * H, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });
}