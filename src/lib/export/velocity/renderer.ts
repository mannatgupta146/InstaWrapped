import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { preloadVelocityAudio } from "./audio";
import { getVelocityTransitionState, VELOCITY_TOTAL_MS } from "./timeline";

const CAR_MODEL_PATH = "/velocity/models/ferrari.glb";
const DRACO_PATH = "/velocity/draco/";
const HDRI_PATH = "/velocity/env/mountain_day.hdr";

const Z_MIN = -30;
const Z_MAX = 760;
const TUNNEL_START = 330;
const TUNNEL_END = 422;

// ── Deterministic noise & continuous road spline ─────────────────────────────

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function roadCenterX(z: number): number {
  // Straighten smoothly through the tunnel (330..422)
  const tunnelFlat =
    1 -
    smoothstep(TUNNEL_START - 35, TUNNEL_START + 5, z) *
      (1 - smoothstep(TUNNEL_END - 5, TUNNEL_END + 35, z));
  return (Math.sin(z * 0.017) * 14.0 + Math.cos(z * 0.009) * 6.0) * (0.25 + 0.75 * tunnelFlat);
}

function roadElevationY(z: number): number {
  // Gentle climb through mountains, level out along coastal cliff
  const climb = smoothstep(0, 320, z) * 9.5;
  const wave = Math.sin(z * 0.014) * 1.1;
  const coastDrop = smoothstep(420, 620, z) * 2.5;
  return Math.max(0.5, 1.0 + climb + wave - coastDrop);
}

function getRoadFrame(z: number): {
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
} {
  const dz = 0.4;
  const p0 = new THREE.Vector3(roadCenterX(z - dz), roadElevationY(z - dz), z - dz);
  const p1 = new THREE.Vector3(roadCenterX(z + dz), roadElevationY(z + dz), z + dz);
  const tangent = p1.sub(p0).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  // up × tangent = +X (right-hand side of road facing +Z)
  const right = new THREE.Vector3().crossVectors(up, tangent).normalize();
  return {
    pos: new THREE.Vector3(roadCenterX(z), roadElevationY(z), z),
    tangent,
    right,
  };
}

function terrainHeight(x: number, z: number): number {
  const rx = roadCenterX(z);
  const ry = roadElevationY(z);
  const dx = x - rx;
  const absDx = Math.abs(dx);

  // Carve flat roadbed well below the asphalt deck (+0.14) to prevent Z-fighting
  const inTunnelZone = z > TUNNEL_START - 12 && z < TUNNEL_END + 12;
  const flatHalfW = inTunnelZone ? 8.6 : 6.4;
  if (absDx < flatHalfW) {
    return ry - 0.28;
  }

  const blend = smoothstep(flatHalfW, flatHalfW + 13.0, absDx);
  const ridge = Math.pow(
    1 - Math.abs(fbm(x * 0.014 + 3.1, z * 0.014 + 1.7, 4) * 2 - 1),
    1.55
  );
  const macro = fbm(x * 0.0085, z * 0.0085, 4) * 30.0 + ridge * 24.0;
  const detail = fbm(x * 0.05, z * 0.05, 3) * 2.2;

  // Tunnel mountain ridge (z = 325..428): high mountain mass over the tunnel
  const tunnelRidge =
    smoothstep(TUNNEL_START - 25, TUNNEL_START + 15, z) *
    (1 - smoothstep(TUNNEL_END - 15, TUNNEL_END + 25, z));

  // Coastal cliff drop-off on the right side (+dx) after z = 435
  const coastMix = smoothstep(435, 515, z);

  if (coastMix > 0.01 && dx > 7.5) {
    const cliffDrop = smoothstep(7.5, 24.0, dx);
    const seaBed = -3.8;
    const landH = ry + (macro * 0.65 + detail - 3.0) * blend;
    return THREE.MathUtils.lerp(landH, seaBed, coastMix * cliffDrop);
  }

  const sideBias = dx < 0 ? 1.15 : 0.55 + smoothstep(28, 95, absDx) * 0.8;
  let h = ry + (macro * sideBias + detail - 3.2) * blend;

  if (tunnelRidge > 0.01) {
    const archCover = smoothstep(8.6, 16.0, absDx);
    h = Math.max(h, ry + (13.0 + ridge * 15.0) * tunnelRidge * archCover);
  }
  return h;
}

// Smooth journey distance curve: gentle start -> 18.5 m/s cruise -> smooth stop at 33-39s
function getCarZAtTime(tSec: number): number {
  const startZ = 6.0;
  const cruiseSpeed = 18.8;
  if (tSec <= 3.0) {
    // Ease-in acceleration over first 3s
    const u = tSec / 3.0;
    return startZ + cruiseSpeed * 3.0 * (u * u * (1.5 - 0.5 * u)) * 0.55;
  }
  const zAt3 = startZ + cruiseSpeed * 3.0 * 0.55;
  if (tSec <= 33.0) {
    return zAt3 + (tSec - 3.0) * cruiseSpeed;
  }
  const zAt33 = zAt3 + 30.0 * cruiseSpeed;
  // Smooth deceleration to scenic viewpoint stop from 33s to 39s
  const u = Math.min(1, (tSec - 33.0) / 6.0);
  const decel = u - (u * u * u) / 3; // integral of (1 - u^2)
  return zAt33 + cruiseSpeed * 6.0 * decel * 0.55;
}

// ── Procedural PBR Textures ──────────────────────────────────────────────────

function createAsphaltTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  cCtx.fillStyle = "#2d3036";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  const imgData = cCtx.getImageData(0, 0, size, size);
  const bumpData = bCtx.getImageData(0, 0, size, size);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    const n = hash2(px * 0.73, py * 0.73);
    const grain = (n - 0.5) * 24;
    imgData.data[i] = Math.max(24, Math.min(86, 45 + grain));
    imgData.data[i + 1] = Math.max(26, Math.min(88, 48 + grain));
    imgData.data[i + 2] = Math.max(30, Math.min(94, 54 + grain));

    const bVal = Math.max(0, Math.min(255, 128 + grain * 2.2));
    bumpData.data[i] = bVal;
    bumpData.data[i + 1] = bVal;
    bumpData.data[i + 2] = bVal;
    bumpData.data[i + 3] = 255;
  }
  cCtx.putImageData(imgData, 0, 0);
  bCtx.putImageData(bumpData, 0, 0);

  const drawTrack = (xCenter: number) => {
    const g = cCtx.createLinearGradient(xCenter - 45, 0, xCenter + 45, 0);
    g.addColorStop(0, "rgba(16, 18, 22, 0)");
    g.addColorStop(0.5, "rgba(16, 18, 22, 0.25)");
    g.addColorStop(1, "rgba(16, 18, 22, 0)");
    cCtx.fillStyle = g;
    cCtx.fillRect(xCenter - 45, 0, 90, size);
  };
  drawTrack(size * 0.24);
  drawTrack(size * 0.36);
  drawTrack(size * 0.64);
  drawTrack(size * 0.76);

  // Crisp non-glowing solid white edge lines
  cCtx.fillStyle = "#dcdfe4";
  cCtx.fillRect(size * 0.065, 0, 12, size);
  cCtx.fillRect(size * 0.935 - 12, 0, 12, size);

  // Realistic double-yellow center line
  cCtx.fillStyle = "#cf9b2e";
  cCtx.fillRect(size * 0.5 - 15, 0, 10, size);
  cCtx.fillRect(size * 0.5 + 5, 0, 10, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

function createTerrainTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext("2d")!;

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d")!;

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = fbm(x * 0.022, y * 0.022, 4);
      const n2 = fbm(x * 0.095, y * 0.095, 3);
      const fine = hash2(x * 0.71, y * 0.71);
      const strata = Math.sin(y * 0.085 + n1 * 6.0) * 0.5 + 0.5;
      const crack = Math.pow(Math.abs(n2 * 2 - 1), 0.65);

      const base = 0.62 + n1 * 0.28 + strata * 0.16 + (fine - 0.5) * 0.12;
      const crevice = 0.78 + crack * 0.24;
      const r = Math.max(95, Math.min(255, Math.round(base * crevice * 228)));
      const g = Math.max(90, Math.min(255, Math.round(base * crevice * 214)));
      const b = Math.max(85, Math.min(255, Math.round(base * crevice * 198)));

      cImg.data[idx] = r;
      cImg.data[idx + 1] = g;
      cImg.data[idx + 2] = b;
      cImg.data[idx + 3] = 255;

      const bVal = Math.max(
        0,
        Math.min(255, Math.round((n2 * 0.5 + strata * 0.3 + fine * 0.2) * 255))
      );
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(36, 84);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(36, 84);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

function createFoliageTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c8d4b8";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = hash2(i, 1.1) * size;
    const y = hash2(i, 2.3) * size;
    const r = 2 + hash2(i, 3.7) * 5;
    const v = 135 + Math.floor(hash2(i, 4.9) * 105);
    ctx.fillStyle = `rgb(${Math.round(v * 0.85)}, ${v}, ${Math.round(v * 0.72)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 124);
  g.addColorStop(0, "rgba(0, 0, 0, 0.78)");
  g.addColorStop(0.55, "rgba(0, 0, 0, 0.4)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ── World Geometry Builders ──────────────────────────────────────────────────

function buildRoadAndGuardrails(scene: THREE.Scene): void {
  const steps = 680;
  const roadHalfW = 5.3;
  const shoulderHalfW = 7.1;

  const roadPositions: number[] = [];
  const roadUvs: number[] = [];
  const roadIndices: number[] = [];

  const shoulderPositions: number[] = [];
  const shoulderIndices: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = Z_MIN + t * (Z_MAX - Z_MIN);
    const { pos, right } = getRoadFrame(z);
    const vCoord = (z - Z_MIN) / 14.0;

    // Road deck elevated +0.14 above carved terrain bed
    const lRoad = pos.clone().addScaledVector(right, -roadHalfW);
    const rRoad = pos.clone().addScaledVector(right, roadHalfW);
    roadPositions.push(lRoad.x, lRoad.y + 0.14, lRoad.z, rRoad.x, rRoad.y + 0.14, rRoad.z);
    roadUvs.push(0, vCoord, 1, vCoord);

    // Gravel shoulders
    const lSh = pos.clone().addScaledVector(right, -shoulderHalfW);
    const rSh = pos.clone().addScaledVector(right, shoulderHalfW);
    shoulderPositions.push(lSh.x, lSh.y + 0.06, lSh.z, rSh.x, rSh.y + 0.06, rSh.z);

    if (i < steps) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Upward-facing winding (+Y normal when right = +X and forward = +Z)
      roadIndices.push(a, c, b, b, c, d);
      shoulderIndices.push(a, c, b, b, c, d);
    }
  }

  const { map: asphaltMap, bumpMap: asphaltBump } = createAsphaltTextures();
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltMap,
    bumpMap: asphaltBump,
    bumpScale: 0.04,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  const shoulderGeo = new THREE.BufferGeometry();
  shoulderGeo.setAttribute("position", new THREE.Float32BufferAttribute(shoulderPositions, 3));
  shoulderGeo.setIndex(shoulderIndices);
  shoulderGeo.computeVertexNormals();
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0x5c574f,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const shoulderMesh = new THREE.Mesh(shoulderGeo, shoulderMat);
  shoulderMesh.receiveShadow = true;
  scene.add(shoulderMesh);

  // Steel W-beam guardrails
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xa0a9b4,
    roughness: 0.4,
    metalness: 0.72,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x5c636b,
    roughness: 0.65,
    metalness: 0.5,
  });

  const postGeo = new THREE.BoxGeometry(0.11, 0.78, 0.11);
  const postCount = 260;
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount * 2);
  postInst.castShadow = true;
  postInst.receiveShadow = true;

  const leftRailPts: THREE.Vector3[] = [];
  const rightRailPts: THREE.Vector3[] = [];
  const dummy = new THREE.Object3D();
  let pIdx = 0;

  for (let i = 0; i < postCount; i++) {
    const z = Z_MIN + (i / (postCount - 1)) * (Z_MAX - Z_MIN);
    const { pos, right } = getRoadFrame(z);
    for (const side of [-1, 1]) {
      const p = pos.clone().addScaledVector(right, side * 5.85);
      dummy.position.set(p.x, p.y + 0.42, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      postInst.setMatrixAt(pIdx++, dummy.matrix);
      const railPt = p.clone().add(new THREE.Vector3(0, 0.66, 0));
      if (side < 0) leftRailPts.push(railPt);
      else rightRailPts.push(railPt);
    }
  }
  postInst.instanceMatrix.needsUpdate = true;
  scene.add(postInst);

  for (const pts of [leftRailPts, rightRailPts]) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const railGeo = new THREE.TubeGeometry(curve, 300, 0.11, 6, false);
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.castShadow = true;
    rail.receiveShadow = true;
    scene.add(rail);
  }
}

function buildTunnel(scene: THREE.Scene): void {
  const tunnelLen = TUNNEL_END - TUNNEL_START;
  const segs = 40;
  const innerR = 7.4;
  const outerR = 13.5;

  const buildArch = (r: number, heightScale: number): THREE.BufferGeometry => {
    const radialSegs = 24;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iz = 0; iz <= segs; iz++) {
      const worldZ = TUNNEL_START + (iz / segs) * tunnelLen;
      const { pos: rPos, right } = getRoadFrame(worldZ);
      for (let ir = 0; ir <= radialSegs; ir++) {
        const theta = (ir / radialSegs) * Math.PI; // 0 = right, PI = left
        const lx = Math.cos(theta) * r;
        const ly = Math.sin(theta) * r * heightScale;
        const pt = rPos.clone().addScaledVector(right, lx);
        positions.push(pt.x, pt.y + ly - 0.15, pt.z);
        uvs.push(ir / radialSegs, (iz / segs) * 8);
      }
    }
    for (let iz = 0; iz < segs; iz++) {
      for (let ir = 0; ir < radialSegs; ir++) {
        const a = iz * (radialSegs + 1) + ir;
        const b = a + 1;
        const c = a + radialSegs + 1;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  // Concrete inner liner
  const innerGeo = buildArch(innerR, 0.88);
  const tunnelMat = new THREE.MeshStandardMaterial({
    color: 0x5c626a,
    roughness: 0.86,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const innerMesh = new THREE.Mesh(innerGeo, tunnelMat);
  innerMesh.receiveShadow = true;
  scene.add(innerMesh);

  // Outer rocky mountain shell covering the tunnel roof so nothing pokes out to the sky
  const outerGeo = buildArch(outerR, 0.92);
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x5f6368,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  scene.add(outerMesh);

  // Concrete portal headwalls at entry & exit
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-outerR, -1);
  portalShape.lineTo(outerR, -1);
  portalShape.lineTo(outerR, outerR * 0.85);
  portalShape.lineTo(-outerR, outerR * 0.85);
  portalShape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI, false);
  hole.lineTo(innerR, -1);
  portalShape.holes.push(hole);

  const portalGeo = new THREE.ExtrudeGeometry(portalShape, {
    depth: 1.6,
    bevelEnabled: false,
    curveSegments: 24,
  });
  const portalMat = new THREE.MeshStandardMaterial({
    color: 0x6b7078,
    roughness: 0.88,
    metalness: 0.05,
  });

  for (const zPortal of [TUNNEL_START - 0.8, TUNNEL_END - 0.8]) {
    const { pos: rPos, tangent } = getRoadFrame(zPortal);
    const portal = new THREE.Mesh(portalGeo, portalMat);
    portal.position.copy(rPos);
    portal.lookAt(rPos.clone().add(tangent));
    portal.castShadow = true;
    portal.receiveShadow = true;
    scene.add(portal);
  }

  // Overhead warm-white LED strip lights recessed inside the inner arch
  const stripGeo = new THREE.BoxGeometry(1.5, 0.08, 2.6);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });
  const lightCount = 12;
  const stripInst = new THREE.InstancedMesh(stripGeo, stripMat, lightCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < lightCount; i++) {
    const z = TUNNEL_START + 5 + (i / (lightCount - 1)) * (tunnelLen - 10);
    const { pos: rPos } = getRoadFrame(z);
    dummy.position.set(rPos.x, rPos.y + innerR * 0.88 - 0.35, z);
    dummy.updateMatrix();
    stripInst.setMatrixAt(i, dummy.matrix);

    if (i % 3 === 0) {
      const pt = new THREE.PointLight(0xffe8c2, 24, 36, 1.4);
      pt.position.set(rPos.x, rPos.y + innerR * 0.88 - 0.75, z);
      scene.add(pt);
    }
  }
  stripInst.instanceMatrix.needsUpdate = true;
  scene.add(stripInst);
}

function buildMountainTerrainAndOcean(scene: THREE.Scene): THREE.Mesh {
  const width = 360;
  const depth = Z_MAX - Z_MIN + 40;
  const segX = 160;
  const segZ = 240;

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, (Z_MIN + Z_MAX) * 0.5);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const grassCol = new THREE.Color(0x4e6b38);
  const sageCol = new THREE.Color(0x74804a);
  const ochreCol = new THREE.Color(0x9b7a58);
  const rockCol = new THREE.Color(0x575d66);
  const peakCol = new THREE.Color(0xa6a39c);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);

    const n = fbm(x * 0.032, z * 0.032, 3);
    const slope = Math.abs(terrainHeight(x + 1.4, z) - h) / 1.4;
    if (slope > 0.55) {
      // Exposed cliff strata: blend warm sandstone ochre & slate rock, lighter near peaks
      tmpCol.copy(ochreCol).lerp(rockCol, smoothstep(0.55, 1.15, slope));
      if (h > 26) {
        tmpCol.lerp(peakCol, smoothstep(26, 44, h) * 0.65);
      }
    } else {
      // Alpine meadow -> sage brush -> warm dry scree
      tmpCol.copy(grassCol).lerp(sageCol, smoothstep(0.25, 0.58, n));
      tmpCol.lerp(ochreCol, smoothstep(0.58, 0.85, n) * 0.65);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const { map: terrainMap, bumpMap: terrainBump } = createTerrainTextures();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: terrainMap,
    bumpMap: terrainBump,
    bumpScale: 0.72,
    roughness: 0.92,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Coastal Ocean Water Plane (visible along z = 435..780 on the right cliffside)
  const oceanGeo = new THREE.PlaneGeometry(320, 420, 32, 32);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x164e63,
    roughness: 0.14,
    metalness: 0.65,
    envMapIntensity: 1.4,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.set(110, -0.8, 600);
  ocean.receiveShadow = true;
  scene.add(ocean);

  return ocean;
}

function buildInstancedTreesAndRocks(scene: THREE.Scene): void {
  // Natural multi-cluster organic trees (no geometric Christmas cones)
  const treeCount = 620;
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.24, 2.5, 7);
  trunkGeo.translate(0, 1.25, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x564130, roughness: 0.94 });

  // Build organic irregular foliage clusters
  const makeCanopy = (rx: number, ry: number, rz: number, ox: number, oy: number, oz: number) => {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const wobble = 0.84 + hash2(vx * 7.3 + ox, vy * 9.1 + vz * 5.7) * 0.34;
      p.setXYZ(i, vx * rx * wobble + ox, vy * ry * wobble + oy, vz * rz * wobble + oz);
    }
    g.computeVertexNormals();
    return g;
  };

  const c1Geo = makeCanopy(1.65, 1.25, 1.55, 0.0, 3.1, 0.0);
  const c2Geo = makeCanopy(1.2, 1.05, 1.25, 0.65, 3.7, 0.35);
  const c3Geo = makeCanopy(1.15, 0.95, 1.15, -0.58, 3.55, -0.32);

  const foliageTex = createFoliageTexture();
  const foliageMat = new THREE.MeshStandardMaterial({
    map: foliageTex,
    bumpMap: foliageTex,
    bumpScale: 0.25,
    roughness: 0.86,
    metalness: 0.0,
  });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const c1Inst = new THREE.InstancedMesh(c1Geo, foliageMat, treeCount);
  const c2Inst = new THREE.InstancedMesh(c2Geo, foliageMat, treeCount);
  const c3Inst = new THREE.InstancedMesh(c3Geo, foliageMat, treeCount);
  for (const m of [trunkInst, c1Inst, c2Inst, c3Inst]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }

  const foliagePalette = [
    new THREE.Color(0x3a5f32), // deep woodland green
    new THREE.Color(0x4d7338), // sunlit forest green
    new THREE.Color(0x637a3d), // olive green
    new THREE.Color(0x788446), // warm sage
    new THREE.Color(0x9a7b38), // golden autumn accent
  ];

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < 1600 && placed < treeCount; i++) {
    const z = Z_MIN + 10 + hash2(i, 1.3) * (Z_MAX - Z_MIN - 20);
    if (z > TUNNEL_START - 12 && z < TUNNEL_END + 12) continue;

    const side = hash2(i, 2.7) > 0.5 ? 1 : -1;
    if (z > 445 && side > 0) continue;

    const offset = 9.5 + Math.pow(hash2(i, 3.9), 0.78) * 82;
    const x = roadCenterX(z) + side * offset;
    const y = terrainHeight(x, z);
    if (y < 0) continue;

    const slope = Math.abs(terrainHeight(x + 1.5, z) - y) / 1.5;
    if (slope > 0.85) continue;

    const sx = 0.75 + hash2(i, 5.1) * 0.85;
    const sy = 0.78 + hash2(i, 5.9) * 1.1;
    dummy.position.set(x, y - 0.18, z);
    dummy.rotation.set(
      (hash2(i, 6.2) - 0.5) * 0.08,
      hash2(i, 6.7) * Math.PI * 2,
      (hash2(i, 7.1) - 0.5) * 0.08
    );
    dummy.scale.set(sx, sy, sx * (0.9 + hash2(i, 7.8) * 0.2));
    dummy.updateMatrix();

    const pIdx = Math.floor(hash2(i, 8.3) * foliagePalette.length);
    tmpColor.copy(foliagePalette[pIdx]);

    trunkInst.setMatrixAt(placed, dummy.matrix);
    c1Inst.setMatrixAt(placed, dummy.matrix);
    c2Inst.setMatrixAt(placed, dummy.matrix);
    c3Inst.setMatrixAt(placed, dummy.matrix);
    c1Inst.setColorAt(placed, tmpColor);
    c2Inst.setColorAt(placed, tmpColor.clone().offsetHSL(0, 0, 0.04));
    c3Inst.setColorAt(placed, tmpColor.clone().offsetHSL(0, 0, -0.04));
    placed++;
  }
  for (const m of [trunkInst, c1Inst, c2Inst, c3Inst]) {
    m.count = placed;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    scene.add(m);
  }

  // Faceted roadside mountain boulders
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x6f7174,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });
  const rockCount = 240;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;

  let rPlaced = 0;
  for (let i = 0; i < 480 && rPlaced < rockCount; i++) {
    const z = Z_MIN + 10 + hash2(i, 9.1) * (Z_MAX - Z_MIN - 20);
    if (z > TUNNEL_START - 16 && z < TUNNEL_END + 16) continue;
    const side = hash2(i, 10.4) > 0.5 ? 1 : -1;
    if (z > 450 && side > 0) continue;
    const offset = 8.4 + hash2(i, 11.8) * 34;
    const x = roadCenterX(z) + side * offset;
    const y = terrainHeight(x, z);
    if (y < -0.5) continue;
    const slope = Math.abs(terrainHeight(x + 1.5, z) - y) / 1.5;
    if (slope > 0.72) continue;

    dummy.position.set(x, y - 0.25, z);
    dummy.rotation.set(hash2(i, 12.2) * 3, hash2(i, 13.5) * 3, hash2(i, 14.1) * 3);
    dummy.scale.set(
      0.6 + hash2(i, 15.1) * 1.6,
      0.45 + hash2(i, 16.3) * 0.95,
      0.6 + hash2(i, 17.7) * 1.5
    );
    dummy.updateMatrix();
    rockInst.setMatrixAt(rPlaced++, dummy.matrix);
  }
  rockInst.count = rPlaced;
  rockInst.instanceMatrix.needsUpdate = true;
  scene.add(rockInst);
}

// ── Engine Singleton & Asset Preloading ──────────────────────────────────────

interface VelocityEngine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  carGroup: THREE.Group;
  wheels: THREE.Object3D[];
  carReady: boolean;
  lastW: number;
  lastH: number;
}

let cachedEngine: VelocityEngine | null = null;
let preloadPromise: Promise<void> | null = null;

function createEngine(): VelocityEngine {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setSize(1280, 720, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fc5e8);
  scene.fog = new THREE.FogExp2(0xc4d5e6, 0.0024);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.25, 420);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4b463e, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.85);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 95;
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 20;
  sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);
  scene.add(sunLight.target);

  buildRoadAndGuardrails(scene);
  buildTunnel(scene);
  buildMountainTerrainAndOcean(scene);
  buildInstancedTreesAndRocks(scene);

  const carGroup = new THREE.Group();
  const shadowGeo = new THREE.PlaneGeometry(2.6, 5.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.025;
  carGroup.add(shadowPlane);
  scene.add(carGroup);

  return {
    renderer,
    scene,
    camera,
    sunLight,
    hemiLight,
    carGroup,
    wheels: [],
    carReady: false,
    lastW: 1280,
    lastH: 720,
  };
}

function getEngine(): VelocityEngine {
  if (!cachedEngine) cachedEngine = createEngine();
  return cachedEngine;
}

export function preloadVelocityAssets(): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve();
  }
  if (preloadPromise) return preloadPromise;

  const eng = getEngine();
  const pmrem = new THREE.PMREMGenerator(eng.renderer);
  pmrem.compileEquirectangularShader();

  const hdriLoad = new Promise<void>((resolve) => {
    const hdrLoader = new HDRLoader();
    hdrLoader.load(
      HDRI_PATH,
      (tex) => {
        const envRT = pmrem.fromEquirectangular(tex);
        eng.scene.environment = envRT.texture;
        eng.scene.background = envRT.texture;
        eng.scene.backgroundBlurriness = 0.02;
        tex.dispose();
        pmrem.dispose();
        resolve();
      },
      undefined,
      () => {
        pmrem.dispose();
        resolve();
      }
    );
  });

  const carLoad = new Promise<void>((resolve, reject) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath(DRACO_PATH);

    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    loader.load(
      CAR_MODEL_PATH,
      (gltf) => {
        const model = gltf.scene;
        model.rotation.y = Math.PI;

        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const mat = obj.material as THREE.MeshStandardMaterial | undefined;
            if (!mat) return;
            if (mat.name === "Body_Color") {
              obj.material = new THREE.MeshPhysicalMaterial({
                color: 0xc2c7cf,
                metalness: 0.82,
                roughness: 0.16,
                clearcoat: 1.0,
                clearcoatRoughness: 0.05,
                envMapIntensity: 1.45,
              });
            } else if (mat.name === "Glass_Gray") {
              obj.material = new THREE.MeshPhysicalMaterial({
                color: 0x101620,
                metalness: 0.15,
                roughness: 0.04,
                transparent: true,
                opacity: 0.52,
                envMapIntensity: 1.6,
              });
            } else if (mat.name === "Taillight_Glass") {
              obj.material = new THREE.MeshStandardMaterial({
                color: 0x880000,
                emissive: 0xd91414,
                emissiveIntensity: 1.15,
                roughness: 0.15,
                metalness: 0.2,
              });
            } else if (mat.name === "Tires") {
              mat.roughness = 0.84;
              mat.metalness = 0.04;
            }
          }
        });

        for (const name of ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"]) {
          const w = model.getObjectByName(name);
          if (w) eng.wheels.push(w);
        }

        eng.carGroup.add(model);
        eng.carReady = true;
        draco.dispose();
        resolve();
      },
      undefined,
      (err) => {
        draco.dispose();
        reject(err);
      }
    );
  });

  preloadPromise = Promise.all([hdriLoad, carLoad, preloadVelocityAudio()]).then(
    () => undefined
  );
  return preloadPromise;
}

// ── Frame Renderer ───────────────────────────────────────────────────────────

export function renderVelocityToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneIndex: number,
  sceneProgress: number,
  _isAnimated = true
): void {
  const eng = getEngine();
  if (!eng.carReady && !preloadPromise) {
    void preloadVelocityAssets();
  }

  if (eng.lastW !== width || eng.lastH !== height) {
    eng.renderer.setSize(width, height, false);
    eng.lastW = width;
    eng.lastH = height;
  }

  const aspect = width / height;
  eng.camera.aspect = aspect;
  eng.camera.fov = aspect > 1.15 ? 42 : aspect >= 0.9 ? 48 : 54;
  eng.camera.updateProjectionMatrix();

  const tr = getVelocityTransitionState(sceneIndex, sceneProgress);
  const tSec = Math.max(0, Math.min(VELOCITY_TOTAL_MS / 1000, tr.elapsedMs / 1000));
  const journeyP = tSec / (VELOCITY_TOTAL_MS / 1000);

  // Gradual daylight -> golden hour sunset progression
  const goldenMix = smoothstep(0.62, 1.0, journeyP);
  const daySun = new THREE.Color(0xfff1d6);
  const sunsetSun = new THREE.Color(0xffaa5e);
  eng.sunLight.color.copy(daySun).lerp(sunsetSun, goldenMix);
  eng.sunLight.intensity = THREE.MathUtils.lerp(2.85, 2.35, goldenMix);
  if (eng.scene.fog instanceof THREE.FogExp2) {
    eng.scene.fog.color
      .setHex(0xc4d5e6)
      .lerp(new THREE.Color(0xdf9f6e), goldenMix * 0.72);
  }

  // Position car cleanly inside the right lane on top of the road deck (+0.14)
  const carZ = getCarZAtTime(tSec);
  const frame = getRoadFrame(carZ);
  const laneOffset = 2.45;
  const carPos = frame.pos.clone().addScaledVector(frame.right, laneOffset);
  const heave = Math.sin(tSec * 3.1) * 0.007;
  carPos.y += 0.14 + heave;

  const aheadFrame = getRoadFrame(carZ + 3.0);
  const aheadPos = aheadFrame.pos.clone().addScaledVector(aheadFrame.right, laneOffset);
  aheadPos.y += 0.14;

  eng.carGroup.position.copy(carPos);
  eng.carGroup.lookAt(aheadPos);

  const wheelAngle = -(carZ / 0.358);
  for (const w of eng.wheels) {
    w.rotation.x = -Math.PI / 2 + wheelAngle;
  }

  eng.sunLight.position.set(
    carPos.x + 26,
    carPos.y + THREE.MathUtils.lerp(34, 15, goldenMix),
    carPos.z + 18
  );
  eng.sunLight.target.position.copy(carPos);
  eng.sunLight.target.updateMatrixWorld();

  // Smooth multi-angle camera choreography across the 39s journey
  const finalPull = smoothstep(33.0, 39.0, tSec);
  const backDist =
    (aspect > 1.15 ? 6.4 : aspect >= 0.9 ? 7.2 : 8.2) +
    Math.sin(tSec * 0.22) * 0.9 +
    finalPull * 3.8;
  const sideShift = -1.6 + Math.sin(tSec * 0.16) * 2.8 - finalPull * 2.4;
  const camHeight =
    (aspect > 1.15 ? 2.05 : 2.35) +
    Math.sin(tSec * 0.18) * 0.45 +
    finalPull * 1.4;

  const camPos = carPos
    .clone()
    .addScaledVector(frame.tangent, -backDist)
    .addScaledVector(frame.right, sideShift);
  camPos.y = carPos.y + camHeight;

  const lookTarget = carPos
    .clone()
    .addScaledVector(frame.tangent, 3.2)
    .add(new THREE.Vector3(0, aspect > 1.15 ? 1.15 : 1.55, 0));

  eng.camera.position.copy(camPos);
  eng.camera.lookAt(lookTarget);

  eng.renderer.render(eng.scene, eng.camera);
  ctx.drawImage(eng.renderer.domElement, 0, 0, width, height);
}
