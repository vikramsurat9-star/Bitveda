import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDragRotation,
  computeTiltAngles,
  isWebGLSoftwareRenderer,
  normalizeSceneHex,
  resolveVaultFinish,
  VAULT_FINISHES,
} from './scene3d';

test('resolveVaultFinish returns requested preset or defaults to emerald-gold', () => {
  assert.equal(resolveVaultFinish('platinum-blue').id, 'platinum-blue');
  assert.equal(resolveVaultFinish('obsidian-chrome').id, 'obsidian-chrome');
  assert.equal(resolveVaultFinish('unknown-id').id, VAULT_FINISHES[0].id);
  assert.equal(resolveVaultFinish(undefined).id, VAULT_FINISHES[0].id);
});

test('computeDragRotation advances yaw freely and clamps pitch within upright bounds', () => {
  const result = computeDragRotation(100, -200, 0.5, 0.1, 0.01);
  assert.equal(Number(result.yaw.toFixed(3)), 1.5);
  assert.equal(result.pitch, -0.6);

  const clampedHigh = computeDragRotation(0, 500, 0, 0.4, 0.01);
  assert.equal(clampedHigh.pitch, 0.6);

  const safeNaN = computeDragRotation(Number.NaN, 10, 1, 0, 0.01);
  assert.equal(safeNaN.yaw, 1);
  assert.equal(Number(safeNaN.pitch.toFixed(2)), 0.1);
});

test('computeTiltAngles clamps normalized pointer input and guards NaN', () => {
  assert.deepEqual(computeTiltAngles(0, 0, 4), { rotateX: 0, rotateY: 0 });
  assert.deepEqual(computeTiltAngles(1, -1, 4), { rotateX: 4, rotateY: 4 });
  assert.deepEqual(computeTiltAngles(5, 5, 3), { rotateX: -3, rotateY: 3 });
  assert.deepEqual(computeTiltAngles(Number.NaN, 0.5, 3), { rotateX: 0, rotateY: 0 });
});

test('normalizeSceneHex preserves valid 6-digit hex colors and falls back safely', () => {
  assert.equal(normalizeSceneHex('#0b52f5', '#000000'), '#0B52F5');
  assert.equal(normalizeSceneHex(' #059669 ', '#000000'), '#059669');
  assert.equal(normalizeSceneHex('#fff', '#081024'), '#081024');
  assert.equal(normalizeSceneHex('', '#081024'), '#081024');
});

test('isWebGLSoftwareRenderer detects software GL renderers without matching hardware GPUs', () => {
  assert.equal(isWebGLSoftwareRenderer('Google SwiftShader'), true);
  assert.equal(isWebGLSoftwareRenderer('llvmpipe (LLVM 15.0.0, 256 bits)'), true);
  assert.equal(isWebGLSoftwareRenderer('Microsoft Basic Render Driver'), true);
  assert.equal(isWebGLSoftwareRenderer('ANGLE (Apple, Apple M2 Pro, OpenGL 4.1)'), false);
  assert.equal(isWebGLSoftwareRenderer('NVIDIA GeForce RTX 4080'), false);
});
