import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const sourceDirectory = new URL(
  '../node_modules/@mediapipe/tasks-vision/wasm/',
  import.meta.url,
);
const targetDirectory = new URL('../public/mediapipe-wasm/', import.meta.url);
const wasmFiles = [
  'vision_wasm_internal.js',
  'vision_wasm_internal.wasm',
  'vision_wasm_nosimd_internal.js',
  'vision_wasm_nosimd_internal.wasm',
];

await mkdir(fileURLToPath(targetDirectory), { recursive: true });
await Promise.all(
  wasmFiles.map((file) =>
    copyFile(
      fileURLToPath(new URL(file, sourceDirectory)),
      fileURLToPath(new URL(file, targetDirectory)),
    ),
  ),
);
