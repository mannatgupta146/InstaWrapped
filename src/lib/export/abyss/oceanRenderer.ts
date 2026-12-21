import * as THREE from "three";
import { getAbyssAsset, type AbyssAssetId } from "./assets";
import { easeInOutCubic, easeOutCubic } from "./timeline";

interface AbyssWebGLContext {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  fishMesh: THREE.InstancedMesh;
  fishCount: number;
  snowPoints: THREE.Points;
  causticMesh: THREE.Mesh;
  causticMat: THREE.ShaderMaterial;
  dummy: THREE.Object3D;
  color: THREE.Color;
}

let cachedGl: AbyssWebGLContext | null = null;

function buildFishGeometry(): THREE.BufferGeometry {
  // Streamlined pelagic fish profile rotated via LatheGeometry -> compressed on X for realistic body width
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.55),   // nose
    new THREE.Vector2(0.08, 0.38),
    new THREE.Vector2(0.11, 0.14),  // mid body
    new THREE.Vector2(0.08, -0.12),
    new THREE.Vector2(0.03, -0.35), // peduncle
    new THREE.Vector2(0.13, -0.55), // forked tail tip
    new THREE.Vector2(0.0, -0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.rotateX(Math.PI / 2); // nose faces +Z
  geo.scale(0.45, 1.0, 1.0); // narrow lateral body
  geo.computeVertexNormals();
  return geo;
}

function getOrCreateAbyssGL(width: number, height: number): AbyssWebGLContext | null {
  if (typeof document === "undefined") return null;

  const targetW = Math.min(960, Math.max(480, Math.round(width * 0.65)));
  const targetH = Math.max(360, Math.round((targetW * height) / Math.max(1, width)));

  if (cachedGl) {
    if (cachedGl.canvas.width !== targetW || cachedGl.canvas.height !== targetH) {
      cachedGl.renderer.setSize(targetW, targetH, false);
      cachedGl.camera.aspect = targetW / targetH;
      cachedGl.camera.updateProjectionMatrix();
    }
    return cachedGl;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(targetW, targetH, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, targetW / targetH, 0.1, 80);
    camera.position.set(0, 0, 10);

    // Natural underwater lighting (sunlight from above + cool ocean fill)
    const sunLight = new THREE.DirectionalLight(0xbbeeff, 2.4);
    sunLight.position.set(3, 12, 6);
    scene.add(sunLight);

    const fillLight = new THREE.HemisphereLight(0x66c2d6, 0x051824, 1.1);
    scene.add(fillLight);

    // 3D Boids Fish School (180 silver pelagic fish)
    const fishCount = 180;
    const fishGeo = buildFishGeometry();
    const fishMat = new THREE.MeshStandardMaterial({
      color: 0xcbe4ee,
      metalness: 0.72,
      roughness: 0.25,
    });
    const fishMesh = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
    fishMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(fishMesh);

    // 3D Suspended Marine Snow
    const snowCount = 300;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.sin(i * 12.9898) * 0.5) * 26;
      snowPositions[i * 3 + 1] = ((i * 78.233) % 18) - 9;
      snowPositions[i * 3 + 2] = ((i * 43.123) % 24) - 16;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0x9de4f5,
      size: 0.085,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    // GLSL Volumetric God-Rays & Caustics Plane
    const causticMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSurfaceLight: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uSurfaceLight;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          // Slanted underwater sunbeams
          vec2 rayUv = vec2(vUv.x * 5.0 - vUv.y * 1.4 + uTime * 0.14, vUv.y * 1.2);
          float rays = noise(rayUv) * 0.6 + noise(rayUv * 2.1 - uTime * 0.1) * 0.4;
          float rayMask = smoothstep(0.35, 0.9, rays) * smoothstep(0.1, 0.95, vUv.y);

          // Subtle caustic shimmer near upper half
          float c1 = noise(vUv * 8.5 + vec2(uTime * 0.25, -uTime * 0.18));
          float c2 = noise(vUv * 12.0 - vec2(uTime * 0.2, uTime * 0.22));
          float caustics = pow(max(0.0, 1.0 - abs(c1 - c2) * 3.2), 3.0) * smoothstep(0.2, 1.0, vUv.y);

          vec3 col = vec3(0.26, 0.72, 0.84) * (rayMask * 0.24 + caustics * 0.16) * uSurfaceLight;
          float alpha = (rayMask * 0.22 + caustics * 0.15) * uSurfaceLight;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const causticGeo = new THREE.PlaneGeometry(24, 16);
    const causticMesh = new THREE.Mesh(causticGeo, causticMat);
    causticMesh.position.set(0, 0.5, -4);
    scene.add(causticMesh);

    cachedGl = {
      canvas,
      renderer,
      scene,
      camera,
      fishMesh,
      fishCount,
      snowPoints,
      causticMesh,
      causticMat,
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
    };
    return cachedGl;
  } catch {
    return null;
  }
}

function drawCoverPlate(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
  alpha: number
) {
  if (alpha <= 0.005) return;
  const baseScale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const drawW = img.naturalWidth * baseScale * zoom;
  const drawH = img.naturalHeight * baseScale * zoom;
  const dx = (width - drawW) * 0.5 + panX;
  const dy = (height - drawH) * 0.5 + panY;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function getSceneAsset(sceneIndex: number): AbyssAssetId {
  switch (sceneIndex) {
    case 0:
      return "surface";
    case 1:
      return "surface";
    case 2:
      return "turtleReef";
    case 3:
      return "whale";
    case 4:
      return "dolphins";
    case 5:
      return "cave";
    case 6:
      return "manta";
    default:
      return "surface";
  }
}

/**
 * Renders the continuous underwater exploration backdrop:
 * depth-based ocean color, photorealistic creature/environment plates with smooth
 * camera motion, Three.js 3D boids fish school + marine snow + volumetric caustics,
 * and subtle documentary acoustic/sonar effects.
 */
export function drawAbyssOceanBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneIndex: number,
  p: number,
  depthMeters: number,
  timeMs: number
): void {
  const isPortrait = height > width;
  const tSec = timeMs / 1000;

  // 1. Base depth-aware ocean gradient
  const depthNorm = Math.min(1, depthMeters / 140);
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(
    0,
    depthNorm < 0.35
      ? "#083a52"
      : depthNorm < 0.7
        ? "#052538"
        : "#031522"
  );
  bg.addColorStop(1, "#020b14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Smooth cross-dissolve between underwater plates with continuous camera drift
  const assetId = getSceneAsset(sceneIndex);
  const plate = getAbyssAsset(assetId);
  const prevAssetId = sceneIndex > 0 ? getSceneAsset(sceneIndex - 1) : assetId;
  const prevPlate = prevAssetId !== assetId ? getAbyssAsset(prevAssetId) : null;

  const panDirection = sceneIndex % 2 === 0 ? 1 : -1;
  const zoom = 1.04 + p * 0.06;
  const panX = (p - 0.5) * width * 0.035 * panDirection;
  const panY =
    sceneIndex === 0
      ? p * -height * 0.03
      : sceneIndex === 7
        ? (1 - p) * -height * 0.025
        : Math.sin(p * Math.PI) * height * 0.015;

  const inFade = sceneIndex > 0 && p < 0.18 ? easeInOutCubic(p / 0.18) : 1;
  if (prevPlate && inFade < 0.99) {
    drawCoverPlate(ctx, prevPlate, width, height, 1.09, 0, 0, (1 - inFade) * 0.85);
  }
  if (plate) {
    const plateAlpha = sceneIndex === 1 ? 0.52 : 0.94;
    drawCoverPlate(ctx, plate, width, height, zoom, panX, panY, plateAlpha * inFade);
  }

  // 3. Real-time Three.js 3D Boids Fish School + Marine Snow + God-Rays
  const gl = getOrCreateAbyssGL(width, height);
  if (gl) {
    const isCircleScene = sceneIndex === 1;
    const isAscent = sceneIndex === 7;
    const surfaceLight = Math.max(0.22, 1.15 - depthNorm * 0.85 + (isAscent ? p * 0.45 : 0));
    gl.causticMat.uniforms.uTime.value = tSec;
    gl.causticMat.uniforms.uSurfaceLight.value = surfaceLight;

    // Continuous subtle camera sway
    gl.camera.position.x = Math.sin(tSec * 0.35) * 0.35;
    gl.camera.position.y = Math.cos(tSec * 0.28) * 0.22;
    gl.camera.lookAt(0, 0, 0);

    // Update 3D boids school
    const schoolScale = isCircleScene ? 1.0 : 0.48;
    const activeCount = isCircleScene ? gl.fishCount : 55;
    for (let i = 0; i < gl.fishCount; i++) {
      if (i >= activeCount) {
        gl.dummy.position.set(0, 0, 100);
        gl.dummy.scale.setScalar(0);
        gl.dummy.updateMatrix();
        gl.fishMesh.setMatrixAt(i, gl.dummy.matrix);
        continue;
      }

      const phase = i * 0.37;
      const lane = (i % 9) - 4;
      const speed = 1.45 + (i % 5) * 0.16;
      const orbitAngle = tSec * speed * 0.32 + phase;

      // In Your Circle (scene 1), fish sweep in a grand pelagic curve on the right/center
      const radius = isCircleScene ? 3.2 + (i % 7) * 0.45 : 5.5 + (i % 6) * 0.7;
      const fx =
        (isCircleScene ? (isPortrait ? 0.6 : 2.1) : 2.6) +
        Math.cos(orbitAngle) * radius * (isPortrait ? 0.7 : 1.0);
      const fy =
        (isCircleScene && isPortrait ? -1.4 : 0.15) +
        Math.sin(orbitAngle * 1.15 + lane * 0.2) * 1.8 +
        lane * 0.22;
      const fz = Math.sin(orbitAngle) * radius * 0.85 - (isCircleScene ? 1.5 : 4.2);

      // Next position for tangent heading
      const dt = 0.04;
      const nextAngle = orbitAngle + dt * speed * 0.32;
      const nx =
        (isCircleScene ? (isPortrait ? 0.6 : 2.1) : 2.6) +
        Math.cos(nextAngle) * radius * (isPortrait ? 0.7 : 1.0);
      const ny =
        (isCircleScene && isPortrait ? -1.4 : 0.15) +
        Math.sin(nextAngle * 1.15 + lane * 0.2) * 1.8 +
        lane * 0.22;
      const nz = Math.sin(nextAngle) * radius * 0.85 - (isCircleScene ? 1.5 : 4.2);

      gl.dummy.position.set(fx, fy, fz);
      gl.dummy.lookAt(nx, ny, nz);
      // Subtle swimming body wiggle
      gl.dummy.rotateY(Math.sin(tSec * 9.5 + phase) * 0.08);
      const s = schoolScale * (0.28 + ((i * 17) % 10) * 0.022);
      gl.dummy.scale.setScalar(s);
      gl.dummy.updateMatrix();
      gl.fishMesh.setMatrixAt(i, gl.dummy.matrix);
    }
    gl.fishMesh.instanceMatrix.needsUpdate = true;

    // Gentle upward/downward marine snow drift
    gl.snowPoints.position.y = ((tSec * 0.35) % 4) - 2;
    gl.snowPoints.rotation.y = tSec * 0.04;

    gl.renderer.render(gl.scene, gl.camera);
    ctx.drawImage(gl.canvas, 0, 0, width, height);
  }

  // 4. Scene-specific restrained documentary / exploration effects
  if (sceneIndex === 4) {
    // In the DMs: subtle acoustic communication ripples near the dolphins
    const cx = width * (isPortrait ? 0.55 : 0.68);
    const cy = height * (isPortrait ? 0.68 : 0.46);
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const rp = (p * 2.2 + r * 0.33) % 1;
      const rad = Math.min(width, height) * (0.04 + easeOutCubic(rp) * 0.22);
      ctx.strokeStyle = `rgba(145, 228, 245, ${(1 - rp) * 0.28})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  } else if (sceneIndex === 5) {
    // Top Searches: restrained cave sonar pulse
    const cx = width * (isPortrait ? 0.5 : 0.72);
    const cy = height * (isPortrait ? 0.68 : 0.5);
    ctx.save();
    const sp = (p * 1.8) % 1;
    const rad = Math.min(width, height) * (0.05 + easeOutCubic(sp) * 0.32);
    ctx.strokeStyle = `rgba(94, 214, 232, ${(1 - sp) * 0.34})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Local readability scrim behind text zone without darkening the whole ocean
  ctx.save();
  if (sceneIndex === 0 || sceneIndex === 7) {
    const radGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.65
    );
    radGrad.addColorStop(0, "rgba(2, 12, 22, 0.44)");
    radGrad.addColorStop(1, "rgba(2, 12, 22, 0.18)");
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (isPortrait) {
    const vGrad = ctx.createLinearGradient(0, 0, 0, height);
    vGrad.addColorStop(0, "rgba(2, 12, 22, 0.72)");
    vGrad.addColorStop(0.55, "rgba(2, 12, 22, 0.48)");
    vGrad.addColorStop(1, "rgba(2, 12, 22, 0.14)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, width, height);
  } else {
    const hGrad = ctx.createLinearGradient(0, 0, width * 0.72, 0);
    hGrad.addColorStop(0, "rgba(2, 12, 22, 0.72)");
    hGrad.addColorStop(0.65, "rgba(2, 12, 22, 0.42)");
    hGrad.addColorStop(1, "rgba(2, 12, 22, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, width * 0.72, height);
  }
  ctx.restore();
}
