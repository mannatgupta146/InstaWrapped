import * as THREE from "three";
import type { MercuryMorphState } from "./morphing";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform int uShapeA;
  uniform int uShapeB;
  uniform float uBlend;
  uniform float uRipple;
  uniform float uRotY;
  uniform float uRotX;
  uniform vec2 uOffset;
  uniform float uScale;
  uniform float uFloorAlpha;

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float smax(float a, float b, float k) {
    return -smin(-a, -b, k);
  }

  float sdSphere(vec3 p, float r) {
    return length(p) - r;
  }

  float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - r;
  }

  float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
  }

  float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xy) - t.x, p.z);
    return length(q) - t.y;
  }

  float sdCone(vec3 p, vec2 c, float h) {
    vec2 q = h * vec2(c.x / c.y, -1.0);
    vec2 w = vec2(length(p.xz), p.y);
    vec2 a = w - q * clamp(dot(w, q) / dot(q, q), 0.0, 1.0);
    vec2 b = w - q * vec2(clamp(w.x / q.x, 0.0, 1.0), 1.0);
    float k = sign(q.y);
    float d = min(dot(a, a), dot(b, b));
    float s = max(k * (w.x * q.y - w.y * q.x), k * (w.y - q.y));
    return sqrt(d) * sign(s);
  }

  // 0: Polished Metallic Sphere
  float shapeSphere(vec3 p) {
    return sdSphere(p, 0.62);
  }

  // 1: Organic Liquid Ribbon
  float shapeRibbon(vec3 p) {
    vec3 q = p;
    q.y -= sin(q.x * 2.6 + 0.5) * 0.22;
    q.z -= cos(q.x * 2.1) * 0.14;
    float d1 = sdCapsule(q, vec3(-0.78, -0.08, 0.0), vec3(0.78, 0.1, 0.0), 0.14);
    float d2 = sdSphere(q - vec3(0.35, 0.06, 0.0), 0.2);
    return smin(d1, d2, 0.18);
  }

  // 2: Group of 3 Connected Silhouettes
  float shapePeople(vec3 p) {
    // Center person
    float cHead = sdSphere(p - vec3(0.0, 0.26, 0.0), 0.155);
    float cBody = sdRoundBox(p - vec3(0.0, -0.14, 0.0), vec3(0.18, 0.16, 0.09), 0.11);
    float center = smin(cHead, cBody, 0.06);

    // Left person
    float lHead = sdSphere(p - vec3(-0.46, 0.18, -0.06), 0.125);
    float lBody = sdRoundBox(p - vec3(-0.46, -0.16, -0.06), vec3(0.14, 0.13, 0.08), 0.09);
    float leftP = smin(lHead, lBody, 0.05);

    // Right person
    float rHead = sdSphere(p - vec3(0.46, 0.18, -0.06), 0.125);
    float rBody = sdRoundBox(p - vec3(0.46, -0.16, -0.06), vec3(0.14, 0.13, 0.08), 0.09);
    float rightP = smin(rHead, rBody, 0.05);

    float bridge = sdCapsule(p, vec3(-0.46, -0.16, -0.06), vec3(0.46, -0.16, -0.06), 0.045);
    return smin(smin(center, leftP, 0.08), smin(rightP, bridge, 0.08), 0.08);
  }

  // 3: Sculpted 3D Heart
  float shapeHeart(vec3 p) {
    vec3 q = p;
    q.y += 0.12;
    q.x = abs(q.x);
    q.z *= 1.35;
    float a = atan(q.x, q.y);
    float r = length(q.xy);
    // Smooth two-lobe heart + lower taper
    float lobe = sdSphere(q - vec3(0.24, 0.24, 0.0), 0.34);
    float body = sdCapsule(q, vec3(0.0, -0.46, 0.0), vec3(0.26, 0.18, 0.0), 0.2);
    float d = smin(lobe, body, 0.12);
    // Subtle front-back bevel
    return smax(d, abs(p.z) - 0.22, 0.08) + 0.0 * (a + r);
  }

  // 4: Metallic Bookmark with V-notch
  float shapeBookmark(vec3 p) {
    float plate = sdRoundBox(p, vec3(0.32, 0.48, 0.085), 0.065);
    vec3 n = p - vec3(0.0, -0.48, 0.0);
    n.xy = rot2(0.785398) * n.xy;
    float notch = sdRoundBox(n, vec3(0.22, 0.22, 0.3), 0.02);
    return smax(plate, -notch, 0.04);
  }

  // 5: Polished Crown
  float shapeCrown(vec3 p) {
    vec3 q = p + vec3(0.0, 0.12, 0.0);
    float base = sdRoundBox(q - vec3(0.0, -0.14, 0.0), vec3(0.48, 0.1, 0.18), 0.07);
    float c1 = sdCone(q - vec3(0.0, 0.44, 0.0), vec2(0.18, 0.48), 0.5);
    float c2 = sdCone(q - vec3(-0.34, 0.34, 0.0), vec2(0.14, 0.42), 0.42);
    float c3 = sdCone(q - vec3(0.34, 0.34, 0.0), vec2(0.14, 0.42), 0.42);
    float tips = smin(c1, smin(c2, c3, 0.08), 0.08);
    float crown = smin(base, tips, 0.1);
    float orb1 = sdSphere(q - vec3(0.0, 0.46, 0.0), 0.065);
    float orb2 = sdSphere(q - vec3(-0.34, 0.36, 0.0), 0.055);
    float orb3 = sdSphere(q - vec3(0.34, 0.36, 0.0), 0.055);
    return smin(crown, smin(orb1, smin(orb2, orb3, 0.03), 0.03), 0.03);
  }

  // 6: Metallic Paper Plane
  float shapePaperPlane(vec3 p) {
    vec3 q = p;
    q.xz = rot2(-0.35) * q.xz;
    q.xy = rot2(0.18) * q.xy;
    float wingL = sdCapsule(q, vec3(-0.55, -0.14, 0.24), vec3(0.58, 0.08, 0.0), 0.065);
    float wingR = sdCapsule(q, vec3(-0.55, -0.14, -0.24), vec3(0.58, 0.08, 0.0), 0.065);
    float body = sdCapsule(q, vec3(-0.48, -0.02, 0.0), vec3(0.6, 0.08, 0.0), 0.09);
    float fin = sdRoundBox(q - vec3(-0.1, -0.08, 0.0), vec3(0.34, 0.09, 0.03), 0.025);
    return smin(smin(wingL, wingR, 0.14), smin(body, fin, 0.08), 0.1);
  }

  // 7: Metallic Magnifying Glass
  float shapeMagnifier(vec3 p) {
    vec3 q = p;
    q.xy = rot2(0.18) * q.xy;
    float ring = sdTorus(q - vec3(-0.1, 0.14, 0.0), vec2(0.38, 0.085));
    float handle = sdCapsule(q, vec3(0.17, -0.13, 0.0), vec3(0.56, -0.52, 0.0), 0.08);
    return smin(ring, handle, 0.06);
  }

  // 8: Abstract Liquid-Metal Personality Sculpture
  float shapeAbstract(vec3 p) {
    vec3 q = p;
    q.xz = rot2(0.4) * q.xz;
    float t1 = sdTorus(q, vec2(0.42, 0.11));
    vec3 q2 = q;
    q2.yz = rot2(1.1) * q2.yz;
    q2.xy = rot2(0.6) * q2.xy;
    float t2 = sdTorus(q2, vec2(0.36, 0.095));
    float core = sdSphere(q, 0.22);
    return smin(smin(t1, t2, 0.14), core, 0.14);
  }

  // 9: Instagram-inspired Camera Symbol
  float shapeIGCamera(vec3 p) {
    float outer = sdRoundBox(p, vec3(0.46, 0.46, 0.09), 0.14);
    float inner = sdRoundBox(p, vec3(0.33, 0.33, 0.2), 0.09);
    float frame = smax(outer, -inner, 0.03);
    float lens = sdTorus(p, vec2(0.18, 0.055));
    float dotV = sdSphere(p - vec3(0.24, 0.24, 0.02), 0.045);
    return min(frame, min(lens, dotV));
  }

  // 10: Flowing Chrome Base Wave
  float shapeWave(vec3 p) {
    vec3 q = p;
    q.y -= sin(q.x * 2.2 + uTime * 1.4) * 0.12 + cos(q.z * 2.0) * 0.05;
    return sdRoundBox(q + vec3(0.0, 0.08, 0.0), vec3(1.5, 0.11, 0.45), 0.08);
  }

  float evalShape(vec3 p, int id) {
    if (id == 0) return shapeSphere(p);
    if (id == 1) return shapeRibbon(p);
    if (id == 2) return shapePeople(p);
    if (id == 3) return shapeHeart(p);
    if (id == 4) return shapeBookmark(p);
    if (id == 5) return shapeCrown(p);
    if (id == 6) return shapePaperPlane(p);
    if (id == 7) return shapeMagnifier(p);
    if (id == 8) return shapeAbstract(p);
    if (id == 9) return shapeIGCamera(p);
    return shapeWave(p);
  }

  float mapScene(vec3 p) {
    vec3 q = p;
    q.xz = rot2(uRotY) * q.xz;
    q.yz = rot2(uRotX) * q.yz;
    q /= max(0.25, uScale);

    float dA = evalShape(q, uShapeA);
    float dB = evalShape(q, uShapeB);
    float d = mix(dA, dB, uBlend);

    // Organic liquid-metal surface ripple during morphs
    if (uRipple > 0.001) {
      float wave = sin(q.x * 6.0 + uTime * 3.5) * cos(q.y * 5.5 - uTime * 2.5) * sin(q.z * 5.0);
      d += wave * uRipple * 0.11;
    }
    return d * max(0.25, uScale);
  }

  vec3 calcNormal(vec3 p) {
    const float h = 0.0022;
    const vec2 k = vec2(1, -1);
    return normalize(
      k.xyy * mapScene(p + k.xyy * h) +
      k.yyx * mapScene(p + k.yyx * h) +
      k.yxy * mapScene(p + k.yxy * h) +
      k.xxx * mapScene(p + k.xxx * h)
    );
  }

  // Procedural Apple-style studio softbox environment reflection
  vec3 sampleStudioEnv(vec3 R) {
    vec3 col = vec3(0.025, 0.027, 0.032);

    // Crisp overhead softbox strip
    float topStrip = smoothstep(0.55, 0.92, R.y) * smoothstep(0.55, 0.0, abs(R.z));
    col += vec3(1.55, 1.56, 1.6) * topStrip;

    // Key light softbox (upper left front)
    vec3 keyDir = normalize(vec3(-0.62, 0.58, 0.52));
    float keySoft = pow(max(dot(R, keyDir), 0.0), 10.0);
    float keyCore = smoothstep(0.84, 0.96, dot(R, keyDir));
    col += vec3(1.15, 1.16, 1.2) * (keySoft * 0.65 + keyCore * 1.35);

    // Cool silver rim panel (right)
    vec3 rimDir = normalize(vec3(0.82, 0.18, -0.38));
    float rimPanel = pow(max(dot(R, rimDir), 0.0), 7.0);
    col += vec3(0.75, 0.82, 0.95) * rimPanel * 1.1;

    // Subtle warm-platinum lower bounce
    vec3 bounceDir = normalize(vec3(-0.25, -0.78, 0.45));
    float bounce = pow(max(dot(R, bounceDir), 0.0), 5.0);
    col += vec3(0.32, 0.3, 0.29) * bounce;

    // Studio horizon band for liquid-chrome contrast
    float horizon = exp(-abs(R.y + 0.06) * 8.5) * smoothstep(-0.3, 0.7, R.z);
    col += vec3(0.45, 0.47, 0.52) * horizon;

    return col;
  }

  vec3 acesFilm(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    uv.x *= aspect;

    // Shift camera ray origin opposite to desired screen offset
    vec2 shifted = uv - uOffset * vec2(aspect, 1.0);
    vec3 ro = vec3(shifted * 1.32, 2.75);
    vec3 rd = normalize(vec3(shifted * 0.12, -1.0));

    float t = 0.0;
    bool hit = false;
    for (int i = 0; i < 72; i++) {
      vec3 p = ro + rd * t;
      float d = mapScene(p);
      if (d < 0.0018) {
        hit = true;
        break;
      }
      t += d * 0.85;
      if (t > 6.0) break;
    }

    vec3 outCol = vec3(0.0);
    float alpha = 0.0;

    if (hit) {
      vec3 p = ro + rd * t;
      vec3 N = calcNormal(p);
      vec3 V = -rd;
      vec3 R = reflect(-V, N);

      float NoV = max(dot(N, V), 0.0);
      float fresnel = 0.74 + 0.26 * pow(1.0 - NoV, 4.0);

      vec3 envCol = sampleStudioEnv(R);
      // Subtle dark silver base + pure specular chrome reflection
      vec3 chrome = envCol * fresnel + vec3(0.035, 0.038, 0.044) * (1.0 - fresnel);

      // Crisp studio rim accent
      float rim = pow(1.0 - NoV, 3.2);
      chrome += vec3(0.28, 0.3, 0.35) * rim;

      outCol = acesFilm(chrome);
      alpha = 1.0;
    } else if (uFloorAlpha > 0.01 && rd.y < -0.02) {
      // Subtle dark reflective studio floor sheen
      float ft = (-0.82 - ro.y) / rd.y;
      if (ft > 0.0 && ft < 6.0) {
        vec3 fp = ro + rd * ft;
        float rad = length(fp.xz);
        float glow = exp(-rad * 2.1) * uFloorAlpha * 0.24;
        outCol = vec3(glow * 0.9, glow * 0.92, glow);
        alpha = clamp(glow * 2.5, 0.0, 0.45);
      }
    }

    gl_FragColor = vec4(outCol, alpha);
  }
`;

interface MercuryWebGLContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  material: THREE.ShaderMaterial;
  canvas: HTMLCanvasElement;
}

let cachedWebGL: MercuryWebGLContext | null = null;

function getMercuryWebGL(width: number, height: number): MercuryWebGLContext | null {
  if (typeof document === "undefined") return null;

  // Cap internal raymarch resolution for silky 60fps preview & fast export
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const rw = Math.max(2, Math.round(width * scale));
  const rh = Math.max(2, Math.round(height * scale));

  if (!cachedWebGL) {
    try {
      const glCanvas = document.createElement("canvas");
      glCanvas.width = rw;
      glCanvas.height = rh;

      const renderer = new THREE.WebGLRenderer({
        canvas: glCanvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(1);
      renderer.setSize(rw, rh, false);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uResolution: { value: new THREE.Vector2(rw, rh) },
          uTime: { value: 0 },
          uShapeA: { value: 0 },
          uShapeB: { value: 0 },
          uBlend: { value: 0 },
          uRipple: { value: 0 },
          uRotY: { value: 0 },
          uRotX: { value: 0 },
          uOffset: { value: new THREE.Vector2(0, 0) },
          uScale: { value: 1 },
          uFloorAlpha: { value: 0.4 },
        },
      });

      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      scene.add(quad);

      cachedWebGL = { renderer, scene, camera, material, canvas: glCanvas };
    } catch {
      return null;
    }
  } else if (
    cachedWebGL.canvas.width !== rw ||
    cachedWebGL.canvas.height !== rh
  ) {
    cachedWebGL.renderer.setSize(rw, rh, false);
    cachedWebGL.material.uniforms.uResolution.value.set(rw, rh);
  }

  return cachedWebGL;
}

export function renderMercuryObjectToCanvas(
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  morph: MercuryMorphState,
  elapsedSec: number
): void {
  const glCtx = getMercuryWebGL(width, height);
  if (!glCtx) return;

  const u = glCtx.material.uniforms;
  u.uTime.value = elapsedSec;
  u.uShapeA.value = morph.shapeA;
  u.uShapeB.value = morph.shapeB;
  u.uBlend.value = morph.blend;
  u.uRipple.value = morph.ripple;
  u.uRotY.value = morph.rotY;
  u.uRotX.value = morph.rotX;
  u.uOffset.value.set(morph.offsetX, morph.offsetY);
  u.uScale.value = morph.scale;
  u.uFloorAlpha.value = morph.floorAlpha;

  glCtx.renderer.render(glCtx.scene, glCtx.camera);
  targetCtx.drawImage(glCtx.canvas, 0, 0, width, height);
}

export function disposeMercuryRenderer(): void {
  if (!cachedWebGL) return;
  cachedWebGL.material.dispose();
  cachedWebGL.renderer.dispose();
  cachedWebGL = null;
}
