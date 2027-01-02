import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import {
  computeDragRotation,
  DEFAULT_VAULT_FINISH_ID,
  isWebGLSoftwareRenderer,
  normalizeSceneHex,
  resolveVaultFinish,
  VAULT_FINISHES,
  type VaultFinish,
  type VaultFinishId,
} from '../utils/scene3d';

interface Hero3DSceneProps {
  primaryColor?: string;
  accentColor?: string;
  className?: string;
}

const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _euler = new THREE.Euler();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isWebGLSoftwareRenderer(gpu);
  } catch {
    return true;
  }
}

function createCoinFaceTexture(
  symbol: string,
  topLabel: string,
  bottomLabel: string,
  bgDark: string,
  bgLight: string,
  ringHex: string
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2;

  // Deep radial metallic enamel gradient
  const grad = ctx.createRadialGradient(cx - 65, cy - 80, 24, cx, cy, radius);
  grad.addColorStop(0, bgLight);
  grad.addColorStop(0.55, bgDark);
  grad.addColorStop(1, '#060B16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine radial brushed grain lines
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 180; i += 1) {
    const angle = (i / 180) * Math.PI * 2;
    ctx.rotate((Math.PI * 2) / 180);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(radius - 12, 0);
    ctx.stroke();
    void angle;
  }
  ctx.restore();

  // Concentric precision engraved rings
  const ringRadii = [radius - 22, radius - 38, radius - 90];
  ringRadii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 1 ? ringHex : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = idx === 1 ? 3.5 : 1.5;
    ctx.stroke();
  });

  // Radial chapter ticks around outer track
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 60; i += 1) {
    const isMajor = i % 5 === 0;
    ctx.strokeStyle = isMajor ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = isMajor ? 2.6 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -(radius - 46));
    ctx.lineTo(0, -(radius - (isMajor ? 62 : 55)));
    ctx.stroke();
    ctx.rotate((Math.PI * 2) / 60);
  }
  ctx.restore();

  // Subtle curved studio labels
  ctx.save();
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, cx, cy - 126);
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.fillText(bottomLabel, cx, cy + 128);
  ctx.restore();

  // Bold embossed centerpiece symbol
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 210px "Plus Jakarta Sans", system-ui, sans-serif';
  // Shadow recess
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(symbol, cx + 4, cy + 11);
  // Metallic face highlight gradient
  const symGrad = ctx.createLinearGradient(cx, cy - 95, cx, cy + 95);
  symGrad.addColorStop(0, '#FFFFFF');
  symGrad.addColorStop(0.45, '#F1F5F9');
  symGrad.addColorStop(1, ringHex);
  ctx.fillStyle = symGrad;
  ctx.fillText(symbol, cx, cy + 4);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.24)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeveledCoinProfile(radius: number, thickness: number): THREE.Vector2[] {
  const halfT = thickness / 2;
  const bevel = thickness * 0.2;
  return [
    new THREE.Vector2(0, -halfT),
    new THREE.Vector2(radius * 0.88, -halfT),
    new THREE.Vector2(radius * 0.96, -halfT + bevel * 0.35),
    new THREE.Vector2(radius, -halfT + bevel),
    new THREE.Vector2(radius, halfT - bevel),
    new THREE.Vector2(radius * 0.96, halfT - bevel * 0.35),
    new THREE.Vector2(radius * 0.88, halfT),
    new THREE.Vector2(0, halfT),
  ];
}

function buildCoinAssembly(opts: {
  radius: number;
  thickness: number;
  reeds: number;
  metalHex: string;
  trimHex: string;
  faceTex: THREE.CanvasTexture;
  castShadow: boolean;
}) {
  const group = new THREE.Group();

  // 1. Primary sculpted beveled metal hull (LatheGeometry rotated so faces point along ±Z)
  const profile = createBeveledCoinProfile(opts.radius, opts.thickness);
  const hullGeo = new THREE.LatheGeometry(profile, 64);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.computeVertexNormals();
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: opts.metalHex,
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
  });
  const hull = new THREE.Mesh(hullGeo, metalMat);
  hull.castShadow = opts.castShadow;
  hull.receiveShadow = true;
  group.add(hull);

  // 2. Contrasting enameled accent trim collars on front & back
  const trimGeo = new THREE.TorusGeometry(opts.radius * 0.915, opts.thickness * 0.11, 16, 64);
  const trimMat = new THREE.MeshStandardMaterial({
    color: opts.trimHex,
    metalness: 0.35,
    roughness: 0.52,
    emissive: opts.trimHex,
    emissiveIntensity: 0.16,
  });
  const frontTrim = new THREE.Mesh(trimGeo, trimMat);
  frontTrim.position.z = opts.thickness * 0.45;
  const backTrim = new THREE.Mesh(trimGeo, trimMat);
  backTrim.position.z = -opts.thickness * 0.45;
  group.add(frontTrim, backTrim);

  // 3. Recessed front & back high-resolution engraved faces (offset slightly to prevent Z-fighting)
  const faceGeo = new THREE.CircleGeometry(opts.radius * 0.855, 64);
  const faceMat = new THREE.MeshStandardMaterial({
    map: opts.faceTex,
    metalness: 0.48,
    roughness: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.position.z = opts.thickness * 0.5 + 0.004;
  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.position.z = -(opts.thickness * 0.5 + 0.004);
  backFace.rotation.y = Math.PI;
  group.add(frontFace, backFace);

  // 4. Milled edge reeds (InstancedMesh around the coin perimeter)
  const reedGeo = new THREE.BoxGeometry(0.032, 0.022, opts.thickness * 0.62);
  const reedsMesh = new THREE.InstancedMesh(reedGeo, metalMat, opts.reeds);
  for (let i = 0; i < opts.reeds; i += 1) {
    const angle = (i / opts.reeds) * Math.PI * 2;
    _vec3.set(
      Math.cos(angle) * (opts.radius + 0.003),
      Math.sin(angle) * (opts.radius + 0.003),
      0
    );
    _euler.set(0, 0, angle);
    _quat.setFromEuler(_euler);
    _scale.set(1, 1, 1);
    _mat4.compose(_vec3, _quat, _scale);
    reedsMesh.setMatrixAt(i, _mat4);
  }
  reedsMesh.instanceMatrix.needsUpdate = true;
  reedsMesh.computeBoundingSphere();
  group.add(reedsMesh);

  // 5. Crisp optical rim sheen ring
  const rimGlassGeo = new THREE.TorusGeometry(opts.radius * 0.865, 0.018, 12, 64);
  const rimGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const rimFront = new THREE.Mesh(rimGlassGeo, rimGlassMat);
  rimFront.position.z = opts.thickness * 0.525;
  rimFront.renderOrder = 2;
  const rimBack = new THREE.Mesh(rimGlassGeo, rimGlassMat);
  rimBack.position.z = -opts.thickness * 0.525;
  rimBack.renderOrder = 2;
  group.add(rimFront, rimBack);

  return { group, metalMat, trimMat, faceMat };
}

function disposeSceneResources(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      list.forEach((entry) => {
        const std = entry as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.normalMap) std.normalMap.dispose();
        if (std.roughnessMap) std.roughnessMap.dispose();
        entry.dispose();
      });
    }
  });
}

export function Hero3DScene({
  primaryColor = '#0B52F5',
  accentColor = '#059669',
  className = '',
}: Hero3DSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [finishId, setFinishId] = useState<VaultFinishId>(DEFAULT_VAULT_FINISH_ID);
  const [autoSpin, setAutoSpin] = useState(true);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const finishRef = useRef<VaultFinish>(resolveVaultFinish(finishId));
  const autoSpinRef = useRef(autoSpin);
  const primaryHexRef = useRef(normalizeSceneHex(primaryColor, '#0B52F5'));
  const accentHexRef = useRef(normalizeSceneHex(accentColor, '#059669'));

  const targetRotRef = useRef({ yaw: 0.28, pitch: 0.08 });
  const currentRotRef = useRef({ yaw: 0.28, pitch: 0.08 });
  const pointerParallaxRef = useRef({ x: 0, y: 0 });
  const requestDrawRef = useRef<() => void>(() => {});
  const applyFinishRef = useRef<((finish: VaultFinish) => void) | null>(null);
  const applyThemeParticlesRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const next = resolveVaultFinish(finishId);
    finishRef.current = next;
    applyFinishRef.current?.(next);
    requestDrawRef.current();
  }, [finishId]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    requestDrawRef.current();
  }, [autoSpin]);

  useEffect(() => {
    primaryHexRef.current = normalizeSceneHex(primaryColor, '#0B52F5');
    accentHexRef.current = normalizeSceneHex(accentColor, '#059669');
    applyThemeParticlesRef.current?.();
    requestDrawRef.current();
  }, [primaryColor, accentColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = reducedMotionQuery.matches;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialWidth = Math.max(container.clientWidth, 300);
    const initialHeight = Math.max(container.clientHeight, 220);
    renderer.setSize(initialWidth, initialHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D USDT to INR Exchange Vault');
    renderer.domElement.setAttribute('role', 'img');
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialFinish = finishRef.current;
    const bgColor = new THREE.Color(initialFinish.stageBgHex);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(initialFinish.stageBgHex, 0.068);

    const camera = new THREE.PerspectiveCamera(34, initialWidth / initialHeight, 0.1, 45);
    camera.position.set(0, 0.56, initialWidth < 420 ? 7.6 : 6.45);
    camera.lookAt(0, -0.08, 0);

    // Studio Environment Map (PMREM + RoomEnvironment) on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Balanced warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight('#BFDBFE', '#0F172A', 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3DC', 2.4);
    keyLight.position.set(4.6, 5.2, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const sd = 3.2;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60A5FA', 1.85);
    rimLight.position.set(-4.8, 2.2, -3.6);
    scene.add(rimLight);

    const fillEmerald = new THREE.DirectionalLight('#34D399', 1.15);
    fillEmerald.position.set(2.8, -2.2, 2.6);
    scene.add(fillEmerald);

    // Studio softbox highlights on hardware GPUs
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxLeft = new THREE.RectAreaLight('#DBEAFE', 3.4, 3.2, 1.8);
      softboxLeft.position.set(-3.4, 2.1, 3.2);
      softboxLeft.lookAt(0, 0, 0);
      const softboxTop = new THREE.RectAreaLight('#ECFDF5', 2.8, 3.8, 1.4);
      softboxTop.position.set(1.2, 3.4, 1.8);
      softboxTop.lookAt(0, 0, 0);
      scene.add(softboxLeft, softboxTop);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Main rotating vault rig
    const vaultRoot = new THREE.Group();
    vaultRoot.position.set(0, 0.34, 0);
    scene.add(vaultRoot);

    // Build high-resolution engraved coin textures
    let usdtTex = createCoinFaceTexture(
      '₮',
      'USDT · TRC20',
      'INSTANT DESK',
      initialFinish.usdtFacePrimary,
      initialFinish.usdtFaceSecondary,
      initialFinish.usdtMetalHex
    );
    usdtTex.anisotropy = maxAniso;

    let inrTex = createCoinFaceTexture(
      '₹',
      'INR · IMPS',
      'UPI PAYOUT',
      initialFinish.inrFacePrimary,
      initialFinish.inrFaceSecondary,
      initialFinish.inrMetalHex
    );
    inrTex.anisotropy = maxAniso;

    // 1. Central Hero USDT Coin Assembly
    const usdt = buildCoinAssembly({
      radius: 1.06,
      thickness: 0.22,
      reeds: 72,
      metalHex: initialFinish.usdtMetalHex,
      trimHex: initialFinish.usdtTrimHex,
      faceTex: usdtTex,
      castShadow: !isSoftwareGl,
    });
    usdt.group.position.set(-0.56, 0.04, 0.2);
    usdt.group.rotation.y = 0.24;
    vaultRoot.add(usdt.group);

    // 2. Orbiting Secondary INR Coin Assembly
    const inr = buildCoinAssembly({
      radius: 0.82,
      thickness: 0.18,
      reeds: 56,
      metalHex: initialFinish.inrMetalHex,
      trimHex: initialFinish.inrTrimHex,
      faceTex: inrTex,
      castShadow: !isSoftwareGl,
    });
    inr.group.position.set(1.18, 0.22, -0.35);
    inr.group.rotation.y = -0.36;
    vaultRoot.add(inr.group);

    // 3. Dual Gyroscopic Orbital Gimbal Rings
    const ringOuterGeo = new THREE.TorusGeometry(2.15, 0.024, 14, 112);
    const ringOuterMat = new THREE.MeshPhysicalMaterial({
      color: initialFinish.ringPrimaryHex,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.8,
      emissive: initialFinish.ringPrimaryHex,
      emissiveIntensity: 0.25,
    });
    const ringOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat);
    ringOuter.rotation.x = Math.PI * 0.42;
    ringOuter.rotation.y = 0.24;
    vaultRoot.add(ringOuter);

    const ringInnerGeo = new THREE.TorusGeometry(1.74, 0.018, 12, 96);
    const ringInnerMat = new THREE.MeshPhysicalMaterial({
      color: initialFinish.ringSecondaryHex,
      metalness: 0.88,
      roughness: 0.22,
      emissive: initialFinish.ringSecondaryHex,
      emissiveIntensity: 0.28,
    });
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    ringInner.rotation.x = Math.PI * 0.56;
    ringInner.rotation.z = -0.38;
    vaultRoot.add(ringInner);

    // Orbital rail collar nodes (InstancedMesh on outer ring)
    const nodeGeo = new THREE.SphereGeometry(0.055, 14, 14);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      metalness: 0.9,
      roughness: 0.14,
      emissive: initialFinish.ringPrimaryHex,
      emissiveIntensity: 0.45,
    });
    const nodeCount = 8;
    const orbitalNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    for (let i = 0; i < nodeCount; i += 1) {
      const theta = (i / nodeCount) * Math.PI * 2;
      _vec3.set(Math.cos(theta) * 2.15, Math.sin(theta) * 2.15, 0);
      _quat.identity();
      const s = i % 2 === 0 ? 1.15 : 0.78;
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      orbitalNodes.setMatrixAt(i, _mat4);
    }
    orbitalNodes.instanceMatrix.needsUpdate = true;
    orbitalNodes.computeBoundingSphere();
    ringOuter.add(orbitalNodes);

    // 4. Subtle Ambient Micro-Diamonds (InstancedMesh tinted by active site theme)
    const facetGeo = new THREE.OctahedronGeometry(0.058, 0);
    const facetMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      metalness: 0.75,
      roughness: 0.22,
    });
    const facetCount = 28;
    const facets = new THREE.InstancedMesh(facetGeo, facetMat, facetCount);
    const facetAngles: Array<{ r: number; y: number; a: number; scale: number; isAccent: boolean }> =
      [];
    for (let i = 0; i < facetCount; i += 1) {
      const a = (i / facetCount) * Math.PI * 2;
      const r = 2.45 + ((i * 37) % 10) * 0.12;
      const y = (((i * 53) % 100) / 100 - 0.5) * 2.2;
      const sc = 0.78 + ((i * 19) % 10) * 0.04;
      facetAngles.push({ r, y, a, scale: sc, isAccent: i % 2 === 0 });
      _vec3.set(Math.cos(a) * r, y, Math.sin(a) * r);
      _euler.set(i * 0.5, i * 0.8, 0);
      _quat.setFromEuler(_euler);
      _scale.set(sc, sc, sc);
      _mat4.compose(_vec3, _quat, _scale);
      facets.setMatrixAt(i, _mat4);
    }
    facets.instanceMatrix.needsUpdate = true;
    facets.computeBoundingSphere();
    scene.add(facets);

    const updateFacetColors = () => {
      const cPrimary = new THREE.Color(primaryHexRef.current);
      const cAccent = new THREE.Color(accentHexRef.current);
      facetAngles.forEach((item, idx) => {
        _color.copy(item.isAccent ? cAccent : cPrimary);
        facets.setColorAt(idx, _color);
      });
      if (facets.instanceColor) facets.instanceColor.needsUpdate = true;
    };
    updateFacetColors();
    applyThemeParticlesRef.current = updateFacetColors;

    // 5. Grounded Display Stage & Radial Contact Shadow
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, -0.98, 0);
    scene.add(stageGroup);

    const plinthOuterGeo = new THREE.CylinderGeometry(2.1, 2.28, 0.12, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: initialFinish.plinthHex,
      metalness: 0.65,
      roughness: 0.48,
    });
    const plinthOuter = new THREE.Mesh(plinthOuterGeo, plinthMat);
    plinthOuter.position.y = -0.06;
    plinthOuter.receiveShadow = true;
    stageGroup.add(plinthOuter);

    const plinthRingGeo = new THREE.TorusGeometry(2.08, 0.014, 12, 96);
    const plinthRingMat = new THREE.MeshStandardMaterial({
      color: initialFinish.ringPrimaryHex,
      metalness: 0.7,
      roughness: 0.25,
      emissive: initialFinish.ringPrimaryHex,
      emissiveIntensity: 0.4,
    });
    const plinthRing = new THREE.Mesh(plinthRingGeo, plinthRingMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.01;
    stageGroup.add(plinthRing);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.025;
    stageGroup.add(contactShadow);

    // Live finish switcher (replaces textures cleanly & disposes previous ones)
    applyFinishRef.current = (finish: VaultFinish) => {
      bgColor.set(finish.stageBgHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set(finish.stageBgHex);
      }

      usdt.metalMat.color.set(finish.usdtMetalHex);
      usdt.trimMat.color.set(finish.usdtTrimHex);
      usdt.trimMat.emissive.set(finish.usdtTrimHex);
      inr.metalMat.color.set(finish.inrMetalHex);
      inr.trimMat.color.set(finish.inrTrimHex);
      inr.trimMat.emissive.set(finish.inrTrimHex);

      ringOuterMat.color.set(finish.ringPrimaryHex);
      ringOuterMat.emissive.set(finish.ringPrimaryHex);
      ringInnerMat.color.set(finish.ringSecondaryHex);
      ringInnerMat.emissive.set(finish.ringSecondaryHex);
      nodeMat.emissive.set(finish.ringPrimaryHex);
      plinthMat.color.set(finish.plinthHex);
      plinthRingMat.color.set(finish.ringPrimaryHex);
      plinthRingMat.emissive.set(finish.ringPrimaryHex);

      const nextUsdt = createCoinFaceTexture(
        '₮',
        'USDT · TRC20',
        'INSTANT DESK',
        finish.usdtFacePrimary,
        finish.usdtFaceSecondary,
        finish.usdtMetalHex
      );
      nextUsdt.anisotropy = maxAniso;
      usdt.faceMat.map = nextUsdt;
      usdt.faceMat.needsUpdate = true;
      usdtTex.dispose();
      usdtTex = nextUsdt;

      const nextInr = createCoinFaceTexture(
        '₹',
        'INR · IMPS',
        'UPI PAYOUT',
        finish.inrFacePrimary,
        finish.inrFaceSecondary,
        finish.inrMetalHex
      );
      nextInr.anisotropy = maxAniso;
      inr.faceMat.map = nextInr;
      inr.faceMat.needsUpdate = true;
      inrTex.dispose();
      inrTex = nextInr;
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag & pointer parallax handlers
    let dragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerParallaxRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerParallaxRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      targetRotRef.current = computeDragRotation(
        dx,
        dy,
        targetRotRef.current.yaw,
        targetRotRef.current.pitch
      );
      requestDrawRef.current();
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };
    const onPointerLeave = () => {
      dragging = false;
      pointerParallaxRef.current.x = 0;
      pointerParallaxRef.current.y = 0;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      requestDrawRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 160);
      const h = Math.max(Math.round(entry.contentRect.height), 160);
      camera.aspect = w / h;
      // Pull camera gently back on very narrow mobile frames so both coins stay framed
      camera.position.z = w < 420 ? 7.6 : 6.45;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestDrawRef.current();
    });
    resizeObserver.observe(container);

    // Paced animation / software-WebGL loop using afterDraw(tick)
    let disposed = false;
    let frameId = 0;
    let timeoutId = 0;
    let startTime = performance.now();
    let lastTime = startTime;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        timeoutId = window.setTimeout(cb, 120);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    }

    function updateTransforms(now: number) {
      const elapsed = (now - startTime) * 0.001;
      const dt = Math.min((now - lastTime) * 0.001, 0.08);
      lastTime = now;

      if (autoSpinRef.current && !dragging && !prefersReduced) {
        targetRotRef.current.yaw += dt * 0.24;
      }

      const lambda = isSoftwareGl ? 10 : 6;
      const desiredYaw = targetRotRef.current.yaw + pointerParallaxRef.current.x * 0.14;
      const desiredPitch = targetRotRef.current.pitch + pointerParallaxRef.current.y * 0.08;
      currentRotRef.current.yaw = THREE.MathUtils.damp(
        currentRotRef.current.yaw,
        desiredYaw,
        lambda,
        dt || 0.016
      );
      currentRotRef.current.pitch = THREE.MathUtils.damp(
        currentRotRef.current.pitch,
        desiredPitch,
        lambda,
        dt || 0.016
      );

      vaultRoot.rotation.y = currentRotRef.current.yaw;
      vaultRoot.rotation.x = currentRotRef.current.pitch;

      if (!prefersReduced) {
        usdt.group.position.y = 0.04 + Math.sin(elapsed * 1.4) * 0.07;
        usdt.group.rotation.y = 0.24 + Math.sin(elapsed * 0.7) * 0.22;

        inr.group.position.y = 0.22 + Math.cos(elapsed * 1.55) * 0.08;
        inr.group.rotation.y = -0.36 - Math.sin(elapsed * 0.85) * 0.35;

        ringOuter.rotation.z = elapsed * 0.28;
        ringInner.rotation.y = -elapsed * 0.36;
        facets.rotation.y = elapsed * 0.09;
      }
    }

    let renderPending = false;
    function drawSingleFrame(now: number) {
      if (disposed || contextLost) return;
      updateTransforms(now);
      renderer.render(scene, camera);
    }

    requestDrawRef.current = () => {
      if (disposed || contextLost) return;
      if (!prefersReduced) return; // Continuous loop handles it
      if (renderPending) return;
      renderPending = true;
      frameId = requestAnimationFrame((ts) => {
        renderPending = false;
        drawSingleFrame(ts);
      });
    };

    function tick(now: number) {
      if (disposed) return;
      drawSingleFrame(now);
      if (prefersReduced) return;
      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      if (!prefersReduced) {
        lastTime = performance.now();
        tick(lastTime);
      } else {
        drawSingleFrame(performance.now());
      }
    };
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    // Kick off first frame cleanly
    drawSingleFrame(performance.now());
    if (!prefersReduced) {
      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      applyFinishRef.current = null;
      applyThemeParticlesRef.current = null;
      requestDrawRef.current = () => {};
      disposeSceneResources(scene);
      envTarget.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleResetView = () => {
    targetRotRef.current = { yaw: 0.28, pitch: 0.08 };
    requestDrawRef.current();
  };

  return (
    <div
      data-testid="hero-3d-vault"
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-[#081024] shadow-[0_28px_70px_-24px_rgba(8,16,36,0.58)] ${className}`}
    >
      {/* Subtle architectural vignette rim over WebGL canvas — no backdrop-filter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-3xl ring-1 ring-inset ring-white/10"
      />

      {webglUnavailable ? (
        <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 bg-[#081024] px-6 text-center text-white">
          <div className="flex items-center -space-x-3">
            <span className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#D9AE5F] bg-[#064E3B] font-display text-3xl font-extrabold text-white shadow-xl">
              ₮
            </span>
            <span className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-slate-300 bg-[#0C1E4A] font-display text-2xl font-extrabold text-white shadow-xl">
              ₹
            </span>
          </div>
          <p className="text-xs font-medium text-slate-300">
            USDT (TRC20) ↔ INR Instant Exchange Vault
          </p>
        </div>
      ) : (
        <div
          ref={mountRef}
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        />
      )}

      {/* Minimal top-left title label */}
      <div className="pointer-events-none absolute left-4 top-3.5 z-20 flex items-center gap-2 text-[11px] font-medium text-slate-300">
        <span className="text-white/95 font-semibold">3D Exchange Vault</span>
        <span aria-hidden="true" className="text-white/40">
          ·
        </span>
        <span>Drag to rotate</span>
      </div>

      {/* Unified Collapsible Single-Row Bottom Control Dock (no backdrop-filter over WebGL) */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-[#0B142B]/92 px-2.5 py-1 shadow-lg">
        {!controlsCollapsed && (
          <>
            {/* Finish Swatches */}
            <div className="flex items-center gap-1.5 pl-0.5" role="group" aria-label="3D metal finish">
              {VAULT_FINISHES.map((finish) => {
                const active = finish.id === finishId;
                return (
                  <button
                    key={finish.id}
                    type="button"
                    onClick={() => setFinishId(finish.id)}
                    aria-label={`Finish: ${finish.label}`}
                    aria-pressed={active}
                    title={finish.label}
                    className={`h-4.5 w-4.5 rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      active ? 'scale-110 border-white' : 'border-white/30 hover:border-white/70'
                    }`}
                    style={{ backgroundColor: finish.swatchHex }}
                  />
                );
              })}
            </div>

            <span aria-hidden="true" className="h-3.5 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => setAutoSpin((prev) => !prev)}
              aria-label={autoSpin ? 'Pause 3D rotation' : 'Play 3D rotation'}
              aria-pressed={autoSpin}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {autoSpin ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset 3D view"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span aria-hidden="true" className="h-3.5 w-px bg-white/15" />
          </>
        )}

        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          aria-expanded={!controlsCollapsed}
          aria-label={controlsCollapsed ? 'Show 3D controls' : 'Hide 3D controls'}
          className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-1.5 text-[10px] font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
              <span>Controls</span>
            </>
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
