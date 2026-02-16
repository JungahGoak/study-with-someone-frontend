import { useEffect, useRef } from "react";
import { FaceDetector, FilesetResolver } from "@mediapipe/tasks-vision";

interface AvatarRendererOptions {
  stream: MediaStream | null | undefined;
  enabled: boolean;
  isLocal: boolean;
}

export function useAvatarRenderer({
  stream,
  enabled,
  isLocal,
}: AvatarRendererOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const detectorRef = useRef<FaceDetector | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize MediaPipe Face Detector
  useEffect(() => {
    if (!enabled) return;

    let isMounted = true;

    const initDetector = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        
        if (!isMounted) return;

        const detector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
        });

        if (isMounted) {
          detectorRef.current = detector;
        }
      } catch (error) {
        console.error("Failed to initialize face detector:", error);
      }
    };

    initDetector();

    return () => {
      isMounted = false;
      detectorRef.current?.close();
      detectorRef.current = null;
    };
  }, [enabled]);

  // Render loop
  useEffect(() => {
    if (!enabled || !stream || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Create hidden video element
    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.play();
    videoRef.current = video;

    let lastDetectionTime = 0;
    const detectionInterval = 100; // Detect every 100ms for performance

    const render = () => {
      if (!video.readyState || video.readyState < 2) {
        animationFrameRef.current = requestAnimationFrame(render);
        return;
      }

      // Set canvas size to match video
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      // Draw video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Detect faces periodically
      const now = performance.now();
      if (detectorRef.current && now - lastDetectionTime > detectionInterval) {
        lastDetectionTime = now;

        try {
          const detections = detectorRef.current.detectForVideo(
            video,
            now
          );

          // Draw pixel avatar over detected faces
          if (detections.detections && detections.detections.length > 0) {
            detections.detections.forEach((detection) => {
              const bbox = detection.boundingBox;
              if (bbox) {
                drawPixelAvatar(ctx, bbox, isLocal);
              }
            });
          }
        } catch (error) {
          // Silently handle detection errors
        }
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    video.addEventListener("loadeddata", () => {
      render();
    });

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      video.pause();
      video.srcObject = null;
      videoRef.current = null;
    };
  }, [enabled, stream, isLocal]);

  return canvasRef;
}

// Draw pixel art avatar over face
function drawPixelAvatar(
  ctx: CanvasRenderingContext2D,
  bbox: { originX: number; originY: number; width: number; height: number },
  isLocal: boolean
) {
  const x = bbox.originX;
  const y = bbox.originY;
  const w = bbox.width;
  const h = bbox.height;

  // Avatar color
  const color = isLocal ? "#2563eb" : "#9333ea"; // blue for local, purple for remote

  // Clear the face area
  ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
  ctx.fillRect(x, y, w, h);

  // Calculate pixel size based on face size
  const pixelSize = Math.max(w / 16, 4);

  // Draw head
  ctx.fillStyle = color;
  const headX = x + w * 0.2;
  const headY = y + h * 0.1;
  const headW = w * 0.6;
  const headH = h * 0.5;
  ctx.fillRect(headX, headY, headW, headH);

  // Draw white border around head
  ctx.strokeStyle = "white";
  ctx.lineWidth = Math.max(pixelSize / 2, 2);
  ctx.strokeRect(headX, headY, headW, headH);

  // Draw eyes
  ctx.fillStyle = "white";
  const eyeSize = pixelSize * 1.5;
  const eyeY = headY + headH * 0.35;
  const leftEyeX = headX + headW * 0.3;
  const rightEyeX = headX + headW * 0.7;
  ctx.fillRect(leftEyeX - eyeSize / 2, eyeY - eyeSize / 2, eyeSize, eyeSize);
  ctx.fillRect(rightEyeX - eyeSize / 2, eyeY - eyeSize / 2, eyeSize, eyeSize);

  // Draw pupils
  ctx.fillStyle = "black";
  const pupilSize = eyeSize / 2;
  ctx.fillRect(leftEyeX - pupilSize / 2, eyeY - pupilSize / 2, pupilSize, pupilSize);
  ctx.fillRect(rightEyeX - pupilSize / 2, eyeY - pupilSize / 2, pupilSize, pupilSize);

  // Draw mouth
  ctx.fillStyle = "white";
  const mouthW = headW * 0.4;
  const mouthH = pixelSize;
  const mouthX = headX + (headW - mouthW) / 2;
  const mouthY = headY + headH * 0.7;
  ctx.fillRect(mouthX, mouthY, mouthW, mouthH);

  // Draw body
  const bodyX = x + w * 0.3;
  const bodyY = y + h * 0.62;
  const bodyW = w * 0.4;
  const bodyH = h * 0.3;
  ctx.fillStyle = color;
  ctx.fillRect(bodyX, bodyY, bodyW, bodyH);
  ctx.strokeStyle = "white";
  ctx.strokeRect(bodyX, bodyY, bodyW, bodyH);
}
