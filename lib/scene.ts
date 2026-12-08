import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { ElectrodeId, Finish } from "./runtime";
import { sceneState } from "./runtime";

/* ------------------------------------------------------------------ */
/* Model data (extracted from massager_360_viewer.html)                 */
/* ------------------------------------------------------------------ */

type MeshData = {
  group: string;
  mat: string;
  color: [number, number, number, number];
  metal: number;
  rough: number;
  v: string;
  n: string;
  i: string;
  count: number;
};
export type ModelData = {
  meshes: MeshData[];
  positions: Record<string, [number, number, number]>;
};

export const ELECTRODES: ElectrodeId[] = ["mushroom", "comb", "spatula", "curved", "tbar"];

/** Where an electrode screws into the handle (handle-local). */
const SOCKET_Y = 6.56;
/** Pivot centres, so the wand rotates about its middle. */
const ASSEMBLED_CENTER = new THREE.Vector3(0, 4.8, 0);
const KIT_CENTER = new THREE.Vector3(0.25, 2.94, 0);
/** Approximate glow point (top of each electrode, electrode-local). */
const TIP_Y: Record<ElectrodeId, number> = {
  mushroom: 3.5,
  comb: 3.9,
  spatula: 3.6,
  curved: 3.4,
  tbar: 3.7,
};

export type WandPose = {
  x: number;
  y: number;
  z: number;
  scale: number;
  rx: number;
  ry: number;
  rz: number;
  glow: number;
  kit: number;
  spin: number;
};

export const DEFAULT_POSE: WandPose = {
  x: 0,
  y: 0,
  z: 0,
  scale: 1,
  rx: 0,
  ry: 0,
  rz: 0,
  glow: 0.5,
  kit: 0,
  spin: 0,
};

/* ------------------------------------------------------------------ */
/* Finishes                                                             */
/* ------------------------------------------------------------------ */

type Swatch = { color: string; metal: number; rough: number };
const FINISHES: Record<Finish, Record<string, Swatch>> = {
  onyx: {
    body: { color: "#1c1b1e", metal: 0.25, rough: 0.32 },
    grip: { color: "#111013", metal: 0.1, rough: 0.6 },
    stud: { color: "#3a3638", metal: 0.75, rough: 0.3 },
    cap: { color: "#121214", metal: 0.5, rough: 0.28 },
    cord: { color: "#0b0b0c", metal: 0, rough: 0.7 },
    ecap: { color: "#151517", metal: 0.4, rough: 0.3 },
    emetal: { color: "#a9aab0", metal: 1, rough: 0.22 },
  },
  porcelain: {
    body: { color: "#ece4d8", metal: 0.05, rough: 0.36 },
    grip: { color: "#ddd2c3", metal: 0.0, rough: 0.62 },
    stud: { color: "#c3a173", metal: 0.95, rough: 0.28 },
    cap: { color: "#b9946a", metal: 0.95, rough: 0.24 },
    cord: { color: "#e6ddd0", metal: 0, rough: 0.7 },
    ecap: { color: "#b9946a", metal: 0.95, rough: 0.24 },
    emetal: { color: "#d8c3a0", metal: 1, rough: 0.2 },
  },
};

/* ------------------------------------------------------------------ */
/* Shaders                                                              */
/* ------------------------------------------------------------------ */

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

/** Ionised argon: flowing violet filaments inside the glass. */
function plasmaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGlow: { value: 0 },
      uColA: { value: new THREE.Color("#5b2bff") },
      uColB: { value: new THREE.Color("#d9c8ff") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec3 p = position - normal * 0.012;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uGlow; uniform vec3 uColA; uniform vec3 uColB;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      ${NOISE}
      void main(){
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float n = snoise(vP * 3.5 + vec3(0.0, -uTime * 1.6, uTime * 0.4)) * 0.5 + 0.5;
        float fil = snoise(vec3(vP.x * 11.0, vP.y * 2.2 - uTime * 3.4, vP.z * 11.0 + uTime));
        fil = smoothstep(0.45, 0.95, fil);
        float flick = 0.86 + 0.14 * sin(uTime * 63.0) * sin(uTime * 41.0 + vP.y * 4.0);
        float core = (0.25 + 0.75 * n) * (0.35 + f * 1.3) + fil * 0.9;
        vec3 col = mix(uColA, uColB, clamp(n * 0.6 + fil * 0.8, 0.0, 1.0));
        float a = clamp(core * uGlow * flick, 0.0, 1.0);
        gl_FragColor = vec4(col * a * 1.4, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Fresnel edge so clear glass still reads on both ink and bone backgrounds. */
function edgeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color("#ffffff") },
      uStrength: { value: 0.6 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength; uniform float uOpacity;
      varying vec3 vN; varying vec3 vV;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        gl_FragColor = vec4(uColor, f * uStrength * uOpacity);
      }`,
    transparent: true,
    depthWrite: false,
  });
}

function radialTexture(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function decode(s: string) {
  const bin = atob(s);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}

export async function loadModel(onProgress: (p: number) => void): Promise<ModelData> {
  const res = await fetch("/model/wand.json");
  const total = Number(res.headers.get("content-length")) || 1_051_400;
  if (!res.body) return res.json();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress(Math.min(0.99, got / total));
  }
  const all = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  return JSON.parse(new TextDecoder().decode(all));
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

type Electrode = {
  id: ElectrodeId;
  group: THREE.Group;
  glass: THREE.MeshPhysicalMaterial[];
  plasma: THREE.ShaderMaterial[];
  edges: THREE.ShaderMaterial[];
  slot: number; // 0 detached → 1 on the handle
  kitPos: THREE.Vector3;
};

const damp = (cur: number, target: number, k: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-k * dt));

export class WandScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  root = new THREE.Group();
  pivot = new THREE.Group();
  body = new THREE.Group();
  electrodes: Electrode[] = [];
  finishMats: Record<string, THREE.MeshPhysicalMaterial> = {};
  dial!: THREE.MeshPhysicalMaterial;
  glowLight = new THREE.PointLight("#8a5cff", 0, 18, 1.6);
  halo: THREE.Sprite;
  haze: THREE.Sprite;
  ions: THREE.Points;
  ionSeeds: Float32Array;
  dust: THREE.Points;
  pose: WandPose = { ...DEFAULT_POSE, y: -16 };
  spinAngle = 0;
  light = 0; // 0 = dark background, 1 = light background
  halfH = 1;
  halfW = 1;
  private tmp = new THREE.Vector3();
  private tmpColor = new THREE.Color();

  constructor(private canvas: HTMLCanvasElement, data: ModelData) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.85;

    this.camera.position.set(0, 0, 26);

    // Studio lighting: warm key, cool rim, violet glow from the electrode itself.
    const key = new THREE.DirectionalLight("#fff1e0", 2.2);
    key.position.set(6, 9, 10);
    const rim = new THREE.DirectionalLight("#c8d4ff", 2.6);
    rim.position.set(-8, 5, -8);
    const fill = new THREE.DirectionalLight("#ffe6d0", 0.5);
    fill.position.set(-4, -6, 6);
    this.scene.add(key, rim, fill, new THREE.AmbientLight("#ffffff", 0.15));

    this.scene.add(this.root);
    this.root.add(this.pivot);
    this.pivot.add(this.body);
    this.body.add(this.glowLight);

    this.buildModel(data);

    // Halo sprites at the electrode tip.
    const haloTex = radialTexture([
      [0, "rgba(255,255,255,1)"],
      [0.18, "rgba(200,170,255,0.75)"],
      [0.45, "rgba(120,70,255,0.22)"],
      [1, "rgba(90,40,255,0)"],
    ]);
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
    );
    this.haze = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 })
    );
    this.body.add(this.halo, this.haze);

    // Ions: sparks crackling around the active electrode.
    const N = 90;
    this.ionSeeds = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) this.ionSeeds[i] = Math.random();
    const ionGeo = new THREE.BufferGeometry();
    ionGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const dot = radialTexture([
      [0, "rgba(255,255,255,1)"],
      [0.3, "rgba(190,160,255,0.8)"],
      [1, "rgba(120,80,255,0)"],
    ]);
    this.ions = new THREE.Points(
      ionGeo,
      new THREE.PointsMaterial({ size: 0.16, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#c9b4ff" })
    );
    this.body.add(this.ions);

    // Dust motes drifting through the whole page.
    const D = 420;
    const dpos = new Float32Array(D * 3);
    for (let i = 0; i < D; i++) {
      dpos[i * 3] = (Math.random() - 0.5) * 34;
      dpos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      dpos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    }
    const dgeo = new THREE.BufferGeometry();
    dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
    this.dust = new THREE.Points(
      dgeo,
      new THREE.PointsMaterial({ size: 0.07, map: dot, transparent: true, depthWrite: false, opacity: 0.5, color: "#d8c8ff" })
    );
    this.scene.add(this.dust);

    this.resize();
  }

  private buildModel(data: ModelData) {
    const mkFinish = (key: string) => {
      const m = new THREE.MeshPhysicalMaterial({ clearcoat: 0.7, clearcoatRoughness: 0.25 });
      this.finishMats[key] = m;
      return m;
    };
    const finishKey: Record<string, string> = {
      body: "body",
      grip: "grip",
      stud: "stud",
      cap: "cap",
      cord: "cord",
    };
    const sharedEcap = mkFinish("ecap");
    const sharedEmetal = mkFinish("emetal");
    for (const k of Object.values(finishKey)) mkFinish(k);
    this.dial = new THREE.MeshPhysicalMaterial({
      color: "#6b2fd0",
      emissive: "#7c4dff",
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.3,
      clearcoat: 1,
    });
    this.applyFinish(sceneState.finish, 1);

    const egroups = new Map<string, Electrode>();
    for (const id of ELECTRODES) {
      const g = new THREE.Group();
      const p = data.positions[id] ?? [0, 0, 0];
      const e: Electrode = {
        id,
        group: g,
        glass: [],
        plasma: [],
        edges: [],
        slot: id === sceneState.electrode ? 1 : 0,
        kitPos: new THREE.Vector3(p[0] - KIT_CENTER.x, -KIT_CENTER.y, 0),
      };
      egroups.set(id, e);
      this.electrodes.push(e);
      this.pivot.add(g);
    }

    for (const m of data.meshes) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(decode(m.v)), 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(decode(m.n)), 3));
      geo.setIndex(new THREE.BufferAttribute(new Uint32Array(decode(m.i)), 1));
      geo.computeBoundingSphere();

      if (m.group === "body") {
        const mat = m.mat === "purple" ? this.dial : this.finishMats[finishKey[m.mat] ?? "body"];
        this.body.add(new THREE.Mesh(geo, mat));
        continue;
      }
      const e = egroups.get(m.group as ElectrodeId);
      if (!e) continue;
      if (m.mat === "cap") e.group.add(new THREE.Mesh(geo, sharedEcap));
      else if (m.mat === "metal") e.group.add(new THREE.Mesh(geo, sharedEmetal));
      else {
        // Glass: transparent physical shell + fresnel edge + plasma core.
        const glass = new THREE.MeshPhysicalMaterial({
          color: "#e9e2ff",
          roughness: 0.04,
          metalness: 0,
          transparent: true,
          opacity: 0.22,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.6,
          emissive: "#7a4dff",
          emissiveIntensity: 0,
          depthWrite: false,
        });
        const edge = edgeMaterial();
        const plasma = plasmaMaterial();
        e.glass.push(glass);
        e.edges.push(edge);
        e.plasma.push(plasma);
        const core = new THREE.Mesh(geo, plasma);
        core.renderOrder = 2;
        const shell = new THREE.Mesh(geo, glass);
        shell.renderOrder = 3;
        const rim = new THREE.Mesh(geo, edge);
        rim.renderOrder = 4;
        e.group.add(core, shell, rim);
      }
    }
  }

  private applyFinish(finish: Finish, t: number) {
    const sw = FINISHES[finish];
    for (const [k, mat] of Object.entries(this.finishMats)) {
      const s = sw[k];
      if (!s) continue;
      this.tmpColor.set(s.color);
      mat.color.lerp(this.tmpColor, t);
      mat.metalness += (s.metal - mat.metalness) * t;
      mat.roughness += (s.rough - mat.roughness) * t;
    }
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const mobile = w < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.halfH = this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.halfW = this.halfH * this.camera.aspect;
  }

  /** Screen position (CSS px) of a handle-local point. */
  project(local: [number, number, number]) {
    this.tmp.set(local[0], local[1], local[2]);
    this.body.localToWorld(this.tmp);
    this.tmp.project(this.camera);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return { x: (this.tmp.x * 0.5 + 0.5) * w, y: (-this.tmp.y * 0.5 + 0.5) * h };
  }

  update(
    time: number,
    dt: number,
    target: WandPose,
    electrode: ElectrodeId,
    light: number,
    instant: boolean
  ) {
    dt = Math.min(dt, 0.05);
    const k = instant ? 1e4 : 3.0;
    const P = this.pose;
    for (const key of Object.keys(P) as (keyof WandPose)[]) {
      P[key] = damp(P[key], target[key], key === "kit" ? 2.6 : k, dt);
    }
    this.light = damp(this.light, light, instant ? 1e4 : 3, dt);

    // Continuous spin; unwind to the nearest full turn when spinning stops.
    if (!instant && P.spin > 0.01) this.spinAngle += P.spin * dt;
    else {
      const nearest = Math.round(this.spinAngle / (Math.PI * 2)) * Math.PI * 2;
      this.spinAngle = damp(this.spinAngle, nearest, 1.5, dt);
    }

    // Drag (studio) and pointer parallax.
    if (!sceneState.interactive) {
      const ny = Math.round(sceneState.dragYaw / (Math.PI * 2)) * Math.PI * 2;
      sceneState.dragYaw = damp(sceneState.dragYaw, ny, 2, dt);
      sceneState.dragPitch = damp(sceneState.dragPitch, 0, 2, dt);
    }
    const px = instant ? 0 : sceneState.pointerX;
    const py = instant ? 0 : sceneState.pointerY;

    this.root.position.set(P.x + px * 0.25, P.y - py * 0.15, P.z);
    this.root.scale.setScalar(Math.max(0.001, P.scale));
    this.root.rotation.set(
      P.rx + py * 0.07 + sceneState.dragPitch,
      P.ry + this.spinAngle + px * 0.18 + sceneState.dragYaw,
      P.rz,
      "ZXY" // spin about the wand's own axis first, then tilt in screen space
    );

    // Assembled ↔ kit layout.
    const kit = THREE.MathUtils.clamp(P.kit, 0, 1);
    const bodyA = this.tmp.set(-ASSEMBLED_CENTER.x, -ASSEMBLED_CENTER.y, 0);
    this.body.position.set(
      THREE.MathUtils.lerp(bodyA.x, -3.7 - KIT_CENTER.x, kit),
      THREE.MathUtils.lerp(bodyA.y, -KIT_CENTER.y, kit),
      0
    );

    // Electrode swap: outgoing lifts off first, incoming twists down to lock.
    const othersOut = this.electrodes.every((e) => e.id === electrode || e.slot < 0.2);
    let tipY = SOCKET_Y + TIP_Y[electrode];
    for (const e of this.electrodes) {
      const want = e.id === electrode && (othersOut || instant) ? 1 : 0;
      e.slot = instant ? want : damp(e.slot, want, want ? 4.2 : 6, dt);
      const s = e.slot;
      const ax = -ASSEMBLED_CENTER.x;
      const ay = -ASSEMBLED_CENTER.y + SOCKET_Y + (1 - s) * 2.4;
      e.group.position.set(
        THREE.MathUtils.lerp(ax, e.kitPos.x, kit),
        THREE.MathUtils.lerp(ay, e.kitPos.y, kit),
        0
      );
      e.group.rotation.y = (1 - s) * (1 - kit) * Math.PI * 1.5;
      const sc = THREE.MathUtils.lerp(Math.pow(s, 0.6), 1, kit);
      e.group.scale.setScalar(Math.max(0.001, sc));
      e.group.visible = sc > 0.01;

      const active = e.id === electrode ? s : 0;
      const g = P.glow * Math.max(active, kit * 0.6);
      for (const m of e.plasma) {
        m.uniforms.uTime.value = time + e.kitPos.x;
        m.uniforms.uGlow.value = g;
      }
      for (const m of e.glass) m.emissiveIntensity = g * 0.6;
      for (const m of e.edges) {
        m.uniforms.uColor.value.set(this.light > 0.5 ? "#2a2238" : "#f4efff");
        m.uniforms.uStrength.value = THREE.MathUtils.lerp(0.75, 0.55, this.light);
      }
    }
    if (kit > 0.5) tipY = 0; // no single glow point in kit layout

    // Glow light + halo follow the active electrode tip.
    const activeSlot = this.electrodes.find((e) => e.id === electrode)?.slot ?? 0;
    const glow = P.glow * activeSlot * (1 - kit);
    const flicker = instant ? 1 : 0.9 + 0.1 * Math.sin(time * 47) * Math.sin(time * 31);
    this.glowLight.position.set(0, tipY, 0.4);
    this.glowLight.intensity = glow * 26 * flicker;
    this.halo.position.set(-0.05, tipY - 0.1, 0.2);
    this.halo.scale.setScalar(2.6 * glow + 0.001);
    (this.halo.material as THREE.SpriteMaterial).opacity = Math.min(1, glow * 1.1) * flicker;
    this.haze.position.copy(this.halo.position);
    this.haze.scale.setScalar(7.5 * glow + 0.001);
    (this.haze.material as THREE.SpriteMaterial).opacity = glow * 0.32 * (1 - this.light * 0.4);

    // The dial wakes with the current.
    this.dial.emissiveIntensity = 0.35 + P.glow * 1.8 * flicker;

    // Ions crackle around the tip.
    const pos = this.ions.geometry.attributes.position as THREE.BufferAttribute;
    const seeds = this.ionSeeds;
    for (let i = 0; i < pos.count; i++) {
      const a = seeds[i * 4] * Math.PI * 2 + time * (0.6 + seeds[i * 4 + 1] * 1.8);
      const life = (time * (0.35 + seeds[i * 4 + 2] * 0.5) + seeds[i * 4 + 3]) % 1;
      const r = 0.25 + life * 1.3;
      pos.setXYZ(
        i,
        Math.cos(a) * r,
        tipY - 2.2 + seeds[i * 4 + 1] * 2.6 + life * 0.8,
        Math.sin(a) * r
      );
    }
    pos.needsUpdate = true;
    (this.ions.material as THREE.PointsMaterial).opacity = glow * 0.9;
    this.ions.visible = glow > 0.02 && !instant;

    // Finish colour transitions.
    this.applyFinish(sceneState.finish, instant ? 1 : 1 - Math.exp(-4 * dt));

    // Dust drifts; reads violet on ink, warm grey on bone.
    if (!instant) {
      this.dust.rotation.y = time * 0.012;
      this.dust.position.y = Math.sin(time * 0.1) * 0.4;
    }
    const dm = this.dust.material as THREE.PointsMaterial;
    dm.color.set(this.light > 0.5 ? "#6d5a86" : "#d8c8ff");
    dm.opacity = THREE.MathUtils.lerp(0.5, 0.3, this.light);
    dm.blending = this.light > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;

    // Anchored HTML annotations.
    for (const { el, local } of sceneState.anchors.values()) {
      const p = this.project(local);
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
