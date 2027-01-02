export type VaultFinishId = 'emerald-gold' | 'platinum-blue' | 'obsidian-chrome';

export interface VaultFinish {
  id: VaultFinishId;
  label: string;
  swatchHex: string;
  usdtMetalHex: string;
  usdtTrimHex: string;
  usdtFacePrimary: string;
  usdtFaceSecondary: string;
  inrMetalHex: string;
  inrTrimHex: string;
  inrFacePrimary: string;
  inrFaceSecondary: string;
  ringPrimaryHex: string;
  ringSecondaryHex: string;
  stageBgHex: string;
  plinthHex: string;
}

export const VAULT_FINISHES: VaultFinish[] = [
  {
    id: 'emerald-gold',
    label: 'Gold & Emerald',
    swatchHex: '#D4A853',
    usdtMetalHex: '#D9AE5F',
    usdtTrimHex: '#059669',
    usdtFacePrimary: '#064E3B',
    usdtFaceSecondary: '#10B981',
    inrMetalHex: '#CBD5E1',
    inrTrimHex: '#0B52F5',
    inrFacePrimary: '#0C1E4A',
    inrFaceSecondary: '#3B82F6',
    ringPrimaryHex: '#60A5FA',
    ringSecondaryHex: '#34D399',
    stageBgHex: '#081024',
    plinthHex: '#101B36',
  },
  {
    id: 'platinum-blue',
    label: 'Platinum & Blue',
    swatchHex: '#3B82F6',
    usdtMetalHex: '#D5DEE8',
    usdtTrimHex: '#0284C7',
    usdtFacePrimary: '#0C2B4D',
    usdtFaceSecondary: '#38BDF8',
    inrMetalHex: '#94A3B8',
    inrTrimHex: '#1D4ED8',
    inrFacePrimary: '#0B1739',
    inrFaceSecondary: '#60A5FA',
    ringPrimaryHex: '#93C5FD',
    ringSecondaryHex: '#7DD3FC',
    stageBgHex: '#071226',
    plinthHex: '#0E1F3F',
  },
  {
    id: 'obsidian-chrome',
    label: 'Obsidian Chrome',
    swatchHex: '#334155',
    usdtMetalHex: '#9AA6B8',
    usdtTrimHex: '#10B981',
    usdtFacePrimary: '#0B1220',
    usdtFaceSecondary: '#34D399',
    inrMetalHex: '#E2E8F0',
    inrTrimHex: '#64748B',
    inrFacePrimary: '#111827',
    inrFaceSecondary: '#94A3B8',
    ringPrimaryHex: '#CBD5E1',
    ringSecondaryHex: '#10B981',
    stageBgHex: '#070B14',
    plinthHex: '#111827',
  },
];

export const DEFAULT_VAULT_FINISH_ID: VaultFinishId = 'emerald-gold';

export function resolveVaultFinish(id?: string | null): VaultFinish {
  return (
    VAULT_FINISHES.find((finish) => finish.id === id) ?? VAULT_FINISHES[0]
  );
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function computeDragRotation(
  deltaX: number,
  deltaY: number,
  currentYaw: number,
  currentPitch: number,
  sensitivity = 0.0085
): { yaw: number; pitch: number } {
  const safeDx = Number.isFinite(deltaX) ? deltaX : 0;
  const safeDy = Number.isFinite(deltaY) ? deltaY : 0;
  const safeYaw = Number.isFinite(currentYaw) ? currentYaw : 0;
  const safePitch = Number.isFinite(currentPitch) ? currentPitch : 0;

  return {
    yaw: safeYaw + safeDx * sensitivity,
    pitch: clamp(safePitch + safeDy * sensitivity, -0.6, 0.6),
  };
}

export function computeTiltAngles(
  normX: number,
  normY: number,
  maxTiltDeg = 3
): { rotateX: number; rotateY: number } {
  if (!Number.isFinite(normX) || !Number.isFinite(normY)) {
    return { rotateX: 0, rotateY: 0 };
  }
  const safeMax = Number.isFinite(maxTiltDeg) ? Math.max(0, Math.min(12, maxTiltDeg)) : 3;
  const cx = clamp(normX, -1, 1);
  const cy = clamp(normY, -1, 1);
  return {
    rotateX: Number((-cy * safeMax).toFixed(3)),
    rotateY: Number((cx * safeMax).toFixed(3)),
  };
}

export function normalizeSceneHex(hex: string | undefined | null, fallback: string): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

export function isWebGLSoftwareRenderer(rendererString: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);
}
