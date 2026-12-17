import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';

export function renderFilteredFrame(
  output: CanvasRenderingContext2D,
  input: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  detector: FaceLandmarker | null,
) {
  const { width, height } = output.canvas;
  output.fillStyle = 'black';
  output.fillRect(0, 0, width, height);
  if (!detector) return;

  const frame = input.canvas;
  if (frame.width !== width || frame.height !== height) {
    frame.width = width;
    frame.height = height;
  }
  input.drawImage(video, 0, 0);
  const { faceLandmarks } = detector.detectForVideo(frame, performance.now());
  if (faceLandmarks.length && faceLandmarks.every(
    points => drawSunglasses(input, points, width, height)
  )) {
    output.drawImage(frame, 0, 0);
  }
}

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
  return true;
}
