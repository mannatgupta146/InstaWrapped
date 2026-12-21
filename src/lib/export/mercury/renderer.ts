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
  uniform float uHeartFill;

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

  // 1: Sleek Flowing Liquid-Chrome Wave Ribbon
  float shapeRibbon(vec3 p) {
    vec3 q = p;
    q.y -= sin(q.x * 2.6 + uTime * 0.9) * 0.18;
    q.z -= cos(q.x * 2.1 + uTime * 0.6) * 0.11;
    // Tapered thickness along the wave for an organic molten-silver ribbon feel
    float taper = 0.085 + 0.045 * cos(q.x * 1.8);
    return sdCapsule(q, vec3(-0.74, -0.02, 0.0), vec3(0.74, 0.02, 0.0), taper);
  }

  // 2: Group of 3 Connected Organic Silhouettes
  float shapePeople(vec3 p) {
    // Center person: rounded dome shoulders + head
    float cHead = sdSphere(p - vec3(0.0, 0.25, 0.0), 0.155);
    vec3 cb = p - vec3(0.0, -0.22, 0.0);
    cb.y *= 1.35;
    float cBody = smax(sdSphere(cb, 0.26), -cb.y - 0.18, 0.07);
    float center = smin(cHead, cBody, 0.07);

    // Left person
    float lHead = sdSphere(p - vec3(-0.42, 0.16, -0.05), 0.125);
    vec3 lb = p - vec3(-0.42, -0.22, -0.05);
    lb.y *= 1.35;
    float lBody = smax(sdSphere(lb, 0.21), -lb.y - 0.15, 0.06);
    float leftP = smin(lHead, lBody, 0.06);

    // Right person
    float rHead = sdSphere(p - vec3(0.42, 0.16, -0.05), 0.125);
    vec3 rb = p - vec3(0.42, -0.22, -0.05);
    rb.y *= 1.35;
    float rBody = smax(sdSphere(rb, 0.21), -rb.y - 0.15, 0.06);
    float rightP = smin(rHead, rBody, 0.06);

    float bridge = sdCapsule(p, vec3(-0.42, -0.18, -0.05), vec3(0.42, -0.18, -0.05), 0.055);
    return smin(smin(center, leftP, 0.09), smin(rightP, bridge, 0.09), 0.09);
  }

  // Exact 2D Heart SDF (symmetrical lobes, clear cleft, smooth bottom point)
  float sdHeart2D(vec2 p) {
    p.x = abs(p.x);
    if (p.y + p.x > 1.0) {
      return length(p - vec2(0.25, 0.75)) - 0.35355339;
    }
    vec2 a = p - vec2(0.0, 1.0);
    vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
    return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
  }

  // 3: Symmetrical Hollow -> Smooth Inward-Flowing Liquid-Chrome Heart
  float shapeHeart(vec3 p) {
    vec2 q = p.xy * 0.96 + vec2(0.0, 0.52);
    float d2 = sdHeart2D(q) / 0.96;
    float fill = clamp(uHeartFill, 0.0, 1.0);
    // Inner liquid edge flows smoothly inward from the outline (0.0) to the center (-0.52)
    float innerLimit = -0.52 * fill;
    float radial = abs(d2 - clamp(d2, innerLimit, 0.0));
    // Smooth C-infinity radial pillow dome (avoids medial-axis creases inside d2 < 0)
    float r2 = dot(p.xy - vec2(0.0, 0.02), p.xy - vec2(0.0, 0.02));
    float dome = 0.075 * max(0.0, 1.0 - r2 * 2.0) * fill;
    return length(vec2(radial, max(abs(p.z) - dome, 0.0))) - 0.088;
  }

  // 4: Soft-Beveled Metallic Bookmark with V-notch
  float shapeBookmark(vec3 p) {
    float plate = sdRoundBox(p, vec3(0.28, 0.44, 0.075), 0.095);
    vec3 n = p - vec3(0.0, -0.49, 0.0);
    n.xy = rot2(0.785398) * n.xy;
    float notch = sdRoundBox(n, vec3(0.21, 0.21, 0.3), 0.05);
    return smax(plate, -notch, 0.055);
  }

  float sdSegment2D(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }

  float sdTriangle2D(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
    vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
    vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
    vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
    vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
    vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
    float s = sign(e0.x * e2.y - e0.y * e2.x);
    vec2 d = min(
      min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
          vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
      vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x))
    );
    return -sqrt(d.x) * sign(d.y);
  }

  float dot2(vec3 v) { return dot(v, v); }

  float udTriangle3D(vec3 p, vec3 a, vec3 b, vec3 c) {
    vec3 ba = b - a; vec3 pa = p - a;
    vec3 cb = c - b; vec3 pb = p - b;
    vec3 ac = a - c; vec3 pc = p - c;
    vec3 nor = cross(ba, ac);
    return sqrt(
      (sign(dot(cross(ba, nor), pa)) +
       sign(dot(cross(cb, nor), pb)) +
       sign(dot(cross(ac, nor), pc)) < 2.0)
      ?
      min(min(
        dot2(ba * clamp(dot(ba, pa) / dot2(ba), 0.0, 1.0) - pa),
        dot2(cb * clamp(dot(cb, pb) / dot2(cb), 0.0, 1.0) - pb)),
        dot2(ac * clamp(dot(ac, pc) / dot2(ac), 0.0, 1.0) - pc))
      :
      dot(nor, pa) * dot(nor, pa) / dot2(nor)
    );
  }

  // 5: Regal 3D Polished Crown (curved 3D silhouette with wide triangular peaks)
  float shapeCrown(vec3 p) {
    vec3 q = p;
    // Gentle 3D arc curvature so it wraps like a real crown
    q.z += 0.22 * q.x * q.x;
    vec2 s2 = vec2(abs(q.x), q.y);

    // Wide central peak + symmetric outer flared peaks + curved base band
    float centerPeak = sdTriangle2D(s2, vec2(0.0, -0.18), vec2(0.24, -0.18), vec2(0.0, 0.34));
    float sidePeak = sdTriangle2D(s2, vec2(0.14, -0.18), vec2(0.46, 0.22), vec2(0.38, -0.18));
    float band = sdSegment2D(s2, vec2(0.0, -0.22), vec2(0.38, -0.2)) - 0.055;
    float d2 = smin(band, smin(centerPeak, sidePeak, 0.045), 0.045);

    // Extrude into smooth beveled 3D chrome shell
    float crown = smax(d2, abs(q.z) - 0.075, 0.045);
    float orbC = sdSphere(q - vec3(0.0, 0.37, 0.0), 0.055);
    float orbL = sdSphere(q - vec3(-0.47, 0.24, -0.22 * 0.47 * 0.47), 0.048);
    float orbR = sdSphere(q - vec3(0.47, 0.24, -0.22 * 0.47 * 0.47), 0.048);
    return smin(crown, smin(orbC, smin(orbL, orbR, 0.02), 0.02), 0.02);
  }

  // 6: Classic 3D Folded Chrome Paper Plane (deep V-fold, notched tail, cambered wings)
  float shapePaperPlane(vec3 p) {
    vec3 q = p;
    q.xy = rot2(0.16) * q.xy;
    // Subtle wing camber so flat faces catch rich curved chrome studio highlights
    q.y -= 0.14 * q.z * q.z;

    vec3 nose = vec3(0.58, 0.04, 0.0);
    vec3 wingL = vec3(-0.48, 0.2, 0.46);
    vec3 wingR = vec3(-0.48, 0.2, -0.46);
    // Recessed center crease & notched tail so it reads as folded wings, not a flat arrow
    vec3 crease = vec3(-0.28, -0.04, 0.0);
    vec3 keel = vec3(-0.24, -0.26, 0.0);

    float dL = udTriangle3D(q, nose, wingL, crease) - 0.032;
    float dR = udTriangle3D(q, nose, crease, wingR) - 0.032;
    float dK = udTriangle3D(q, nose, crease, keel) - 0.026;
    return smin(smin(dL, dR, 0.03), dK, 0.03);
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
    // Broad silver-grey studio dome so flat/cambered faces never look empty black
    float dome = smoothstep(-0.45, 0.85, R.y);
    vec3 col = mix(vec3(0.075, 0.08, 0.092), vec3(0.32, 0.34, 0.39), dome);

    // Wide overhead softbox diffuser
    float topSoftbox = smoothstep(0.22, 0.88, R.y) * smoothstep(0.92, 0.0, abs(R.z));
    col += vec3(0.95, 0.97, 1.02) * topSoftbox * 0.85;

    // Crisp overhead specular strip
    float topStrip = smoothstep(0.62, 0.95, R.y) * smoothstep(0.45, 0.0, abs(R.z));
    col += vec3(1.45, 1.47, 1.52) * topStrip;

    // Key light softbox (upper left front)
    vec3 keyDir = normalize(vec3(-0.55, 0.58, 0.6));
    float keySoft = pow(max(dot(R, keyDir), 0.0), 6.0);
    float keyCore = smoothstep(0.82, 0.95, dot(R, keyDir));
    col += vec3(1.15, 1.16, 1.2) * (keySoft * 0.68 + keyCore * 1.1);

    // Cool silver rim panel (right)
    vec3 rimDir = normalize(vec3(0.82, 0.2, -0.35));
    float rimPanel = pow(max(dot(R, rimDir), 0.0), 5.0);
    col += vec3(0.75, 0.82, 0.95) * rimPanel * 0.95;

    // Subtle warm-platinum lower bounce
    vec3 bounceDir = normalize(vec3(-0.25, -0.78, 0.45));
    float bounce = pow(max(dot(R, bounceDir), 0.0), 4.0);
    col += vec3(0.34, 0.32, 0.31) * bounce;

    // Studio horizon band for liquid-chrome contrast
    float horizon = exp(-abs(R.y + 0.05) * 6.5) * smoothstep(-0.4, 0.8, R.z);
    col += vec3(0.5, 0.52, 0.58) * horizon;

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
      // Subtle brushed-metal micro-texture & anisotropic sheen
      float grain = sin(p.x * 90.0 + p.z * 35.0) * 0.008 +
                    cos(p.y * 95.0 - p.x * 30.0) * 0.006;
      float micro = fract(sin(dot(p.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      N = normalize(N + vec3(grain + micro * 0.01, grain * 0.6 - micro * 0.008, micro * 0.008));

      vec3 V = -rd;
      vec3 R = reflect(-V, N);

      float NoV = max(dot(N, V), 0.0);
      float fresnel = 0.74 + 0.26 * pow(1.0 - NoV, 4.0);

      vec3 envCol = sampleStudioEnv(R);
      float keyWrap = 0.5 + 0.5 * dot(N, normalize(vec3(-0.35, 0.75, 0.55)));
      vec3 chrome = envCol * fresnel + vec3(0.11, 0.12, 0.14) * keyWrap + grain * 0.18;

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
          uHeartFill: { value: 0 },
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
  u.uHeartFill.value = morph.heartFill;

  glCtx.renderer.render(glCtx.scene, glCtx.camera);
  targetCtx.drawImage(glCtx.canvas, 0, 0, width, height);
}

export function disposeMercuryRenderer(): void {
  if (!cachedWebGL) return;
  cachedWebGL.material.dispose();
  cachedWebGL.renderer.dispose();
  cachedWebGL = null;
}
