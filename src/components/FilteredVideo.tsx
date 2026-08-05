import { useEffect, useRef, useState } from 'react';
import type { FaceLandmarker as FaceLandmarkerType, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { getTranslation } from '../utils/i18n';

const WASM_URL = '/mediapipe-wasm';
const FACE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// Module-level singletons — loaded once per page session
let visionPromise: Promise<unknown> | null = null;
let facePromise: Promise<FaceLandmarkerType> | null = null;

const getVision = () => {
  if (!visionPromise) {
    visionPromise = import('@mediapipe/tasks-vision').then(({ FilesetResolver }) =>
      FilesetResolver.forVisionTasks(WASM_URL)
    );
  }
  return visionPromise;
};

const loadFaceLandmarker = (): Promise<FaceLandmarkerType> => {
  if (!facePromise) {
    facePromise = (async () => {
      const [vision, { FaceLandmarker }] = await Promise.all([
        getVision(),
        import('@mediapipe/tasks-vision'),
      ]);
      return FaceLandmarker.createFromOptions(
        vision as Parameters<typeof FaceLandmarker.createFromOptions>[0],
        {
          baseOptions: { modelAssetPath: FACE_MODEL_URL },
          runningMode: 'VIDEO',
          numFaces: 1,
        }
      );
    })();
  }
  return facePromise;
};

// ─── Drawing ──────────────────────────────────────────────────────────────────

function drawSunglasses(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  w: number,
  h: number
) {
  if (landmarks.length < 468) return;

  const px = (i: number) => landmarks[i].x * w;
  const py = (i: number) => landmarks[i].y * h;

  const leftEyeCx = (px(33) + px(133)) / 2;
  const leftEyeCy = (py(33) + py(133)) / 2;
  const rightEyeCx = (px(362) + px(263)) / 2;
  const rightEyeCy = (py(362) + py(263)) / 2;

  const centerX = (leftEyeCx + rightEyeCx) / 2;
  const centerY = (leftEyeCy + rightEyeCy) / 2;
  const angle = Math.atan2(rightEyeCy - leftEyeCy, rightEyeCx - leftEyeCx);

  const faceW = Math.abs(px(454) - px(234));
  if (faceW < 10) return;

  const glassW = faceW * 0.96;
  const lensW = glassW * 0.43;
  const bridgeW = glassW * 0.14;
  const lensH = faceW * 0.27;
  const armLen = faceW * 0.08;
  const bw = Math.max(2, faceW * 0.014);

  const startX = -glassW / 2;
  const startY = -lensH / 2;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(angle);
  ctx.imageSmoothingEnabled = false;

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(startX + 4, startY + 4, lensW, lensH);
  ctx.fillRect(startX + lensW + bridgeW + 4, startY + 4, lensW, lensH);

  // Lenses
  ctx.fillStyle = 'rgba(8,8,28,0.88)';
  ctx.fillRect(startX, startY, lensW, lensH);
  ctx.fillRect(startX + lensW + bridgeW, startY, lensW, lensH);

  // Bridge
  ctx.fillStyle = 'rgba(40,40,60,0.9)';
  ctx.fillRect(startX + lensW, startY + lensH * 0.32, bridgeW, lensH * 0.36);

  // Temple arms
  ctx.fillRect(startX - armLen, startY + lensH * 0.35, armLen, lensH * 0.14);
  ctx.fillRect(startX + glassW, startY + lensH * 0.35, armLen, lensH * 0.14);

  // Lens shine
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.fillRect(startX + bw, startY + bw, lensW * 0.42, lensH * 0.38);
  ctx.fillRect(startX + lensW + bridgeW + bw, startY + bw, lensW * 0.42, lensH * 0.38);

  // Pixel border
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = bw;
  ctx.strokeRect(startX + bw / 2, startY + bw / 2, lensW - bw, lensH - bw);
  ctx.strokeRect(startX + lensW + bridgeW + bw / 2, startY + bw / 2, lensW - bw, lensH - bw);

  // Arm borders
  ctx.lineWidth = Math.max(1, bw * 0.6);
  ctx.strokeRect(startX - armLen, startY + lensH * 0.35, armLen, lensH * 0.14);
  ctx.strokeRect(startX + glassW, startY + lensH * 0.35, armLen, lensH * 0.14);

  ctx.restore();
}

// ─── Component ────────────────────────────────────────────────────────────────

export interface FilterState {
  sunglasses: boolean;
}

interface FilteredVideoProps {
  stream: MediaStream;
  filters: FilterState;
  onCanvasStream?: (stream: MediaStream | null) => void;
}

export function FilteredVideo({ stream, filters, onCanvasStream }: FilteredVideoProps) {
  const t = getTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const faceLandmarkerRef = useRef<FaceLandmarkerType | null>(null);
  const faceReadyRef = useRef(false);
  const filtersRef = useRef(filters);
  const onCanvasStreamRef = useRef(onCanvasStream);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    onCanvasStreamRef.current = onCanvasStream;
  }, [onCanvasStream]);

  // Wire up hidden video
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    return () => { video.srcObject = null; };
  }, [stream]);

  // Render loop — runs once on mount
  useEffect(() => {
    const render = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0);
          if (filtersRef.current.sunglasses && faceReadyRef.current && faceLandmarkerRef.current) {
            try {
              // Pass canvas (not video) to avoid WebGL framebuffer zero-size errors
              // on some platforms; canvas already has the current frame drawn above.
              const res = faceLandmarkerRef.current.detectForVideo(canvas, performance.now());
              res.faceLandmarks.forEach(lms =>
                drawSunglasses(ctx, lms, canvas.width, canvas.height)
              );
            } catch (e) {
              console.error('[FilteredVideo] detectForVideo error:', e);
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(render);
    };
    rafRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Load face model on demand
  useEffect(() => {
    if (!filters.sunglasses || faceReadyRef.current) return;
    let cancelled = false;
    setIsLoading(true);
    loadFaceLandmarker()
      .then(fl => {
        if (!cancelled) {
          faceLandmarkerRef.current = fl;
          faceReadyRef.current = true;
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.error('MediaPipe model load failed:', err);
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [filters.sunglasses]);

  // Expose canvas stream
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const id = requestAnimationFrame(() => {
      try {
        const cs = (canvas as HTMLCanvasElement & { captureStream(fps?: number): MediaStream }).captureStream(30);
        onCanvasStreamRef.current?.(cs);
      } catch (err) {
        console.error('captureStream failed:', err);
      }
    });
    return () => {
      cancelAnimationFrame(id);
      onCanvasStreamRef.current?.(null);
    };
  }, []);

  return (
    <div className="absolute inset-0">
      <video ref={videoRef} autoPlay playsInline muted className="hidden" />
      <canvas ref={canvasRef} className="w-full h-full object-cover" />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <div className="bg-black border-2 border-white pixel-border px-4 py-2">
            <p className="pixel-font text-white text-[10px] md:text-xs animate-pulse">
              {t.aiLoading}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
