import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { transformWithEsbuild } from 'vite';

const source = await readFile(new URL('../src/utils/filteredFrame.ts', import.meta.url), 'utf8');
const { code } = await transformWithEsbuild(source, 'filteredFrame.ts');
const { renderFilteredFrame } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

test('captured canvas shows only completed overlays or black frames', () => {
  const video = {};
  const input = {
    canvas: {}, drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {},
    fillRect() {}, strokeRect() { this.canvas.filtered = true; }
  };
  const output = {
    canvas: { width: 640, height: 480 },
    fillRect() { this.frame = this.fillStyle; },
    drawImage(frame) { this.frame = frame.filtered ? 'filtered' : 'raw'; }
  };
  const points = Array.from({ length: 468 }, () => ({ x: 0.3, y: 0.5 }));
  points[454].x = 0.7;
  const detector = faceLandmarks => ({ detectForVideo: () => ({ faceLandmarks }) });
  renderFilteredFrame(output, input, video, detector([points]));
  assert.equal(output.frame, 'filtered');
  for (const model of [null, detector([]), detector([[]])]) {
    renderFilteredFrame(output, input, video, model);
    assert.equal(output.frame, 'black');
  }
  assert.throws(() => renderFilteredFrame(output, input, video, {
    detectForVideo() { throw new Error('detector failed'); }
  }), /detector failed/);
  assert.equal(output.frame, 'black');
});
