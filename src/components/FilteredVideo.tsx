import { renderFilteredFrame } from '../utils/filteredFrame';
import { toast } from 'sonner';
import { useEffect, useRef, useState } from 'react';
import type { FaceLandmarker as FaceLandmarkerType } from '@mediapipe/tasks-vision';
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
  const onCanvasStreamRef = useRef(onCanvasStream);
  const [isLoading, setIsLoading] = useState(false);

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
    const frame = document.createElement('canvas');
    const input = frame.getContext('2d');
    const render = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        if (ctx && input) {
          try {
            renderFilteredFrame(ctx, input, video, faceLandmarkerRef.current);
          } catch (error) {
            console.error('Face detection failed:', error);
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
        if (!cancelled) {
          setIsLoading(false);
          toast.error(t.filterError);
        }
      });
    return () => { cancelled = true; };
  }, [filters.sunglasses]);

  // Expose canvas stream
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let captured: MediaStream | undefined;
    const id = requestAnimationFrame(() => {
      try {
        captured = canvas.captureStream(30);
        onCanvasStreamRef.current?.(captured);
      } catch (err) {
        console.error('captureStream failed:', err);
        toast.error(t.filterError);
      }
    });
    return () => {
      cancelAnimationFrame(id);
      captured?.getTracks().forEach(track => track.stop());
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
