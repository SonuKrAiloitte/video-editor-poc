import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ironTexture, oilLabel, powder, puff, rng, rotiTexture, steelRoughness, tubeLabel } from "./textures";

const V2 = (p: [number, number][]) => p.map(([x, y]) => new THREE.Vector2(x, y));
export const shadowed = <T extends THREE.Object3D>(o: T) => {
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
  });
  return o;
};
const lathe = (p: [number, number][], mat: THREE.Material, seg = 96) => new THREE.Mesh(new THREE.LatheGeometry(V2(p), seg), mat);

export const steel = (color = "#d5d4d0") =>
  new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.42, roughnessMap: steelRoughness(), side: THREE.DoubleSide, envMapIntensity: 1.7 });

/** Toothpaste tube standing for itself along +x: round at the nozzle (x = 0), flat at the crimp. */
export function toothpasteTube() {
  const L = 3.1, U = 80, V = 40;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= V; i++) {
    const s = i / V;
    const flat = Math.pow(s, 1.5);
    const ry = 0.5 * (1 - flat) + 0.03, rz = 0.5 + 0.2 * flat;
    for (let j = 0; j <= U; j++) {
      const a = (j / U) * Math.PI * 2;
      // A couple of finger dents, so it does not look factory fresh.
      const dent = 1 - 0.13 * Math.exp(-((s - 0.45) ** 2) / 0.012) * Math.max(0, Math.sin(a)) - 0.08 * Math.exp(-((s - 0.72) ** 2) / 0.006) * Math.max(0, Math.cos(a - 0.9));
      pos.push(-s * L, Math.sin(a) * ry * dent, Math.cos(a) * rz * dent);
      uv.push(1 - s, 0);
      uv[uv.length - 1] = ((j / U) * 2 + 0.25) % 1.00001;
      if (i < V && j < U) {
        const k = i * (U + 1) + j;
        idx.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  // Label mapping: u runs along the tube, v wraps around it (front face centred).
  const fixed: number[] = [];
  for (let i = 0; i <= V; i++) for (let j = 0; j <= U; j++) fixed.push((1 - i / V) * 0.5, (j / U) * 2 + 0.5);
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(fixed, 2));
  geo.computeVertexNormals();
  const label = tubeLabel();
  label.wrapS = label.wrapT = THREE.RepeatWrapping;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25, side: THREE.DoubleSide })));
  const white = new THREE.MeshStandardMaterial({ color: "#efece4", roughness: 0.45, side: THREE.DoubleSide });
  const nozzle = lathe([[0.53, 0], [0.5, 0.07], [0.24, 0.17], [0.2, 0.2], [0.2, 0.46], [0.13, 0.46], [0.13, 0.2]], white);
  nozzle.rotation.z = -Math.PI / 2;
  const crimp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 1.42), white);
  crimp.position.x = -L - 0.08;
  g.add(nozzle, crimp);
  return shadowed(g);
}

const pasteMat = () => new THREE.MeshPhysicalMaterial({ color: "#f4fbf8", roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });

/** Rope of paste along a curve; setDrawRange lets it grow. */
export function pasteRope(points: THREE.Vector3[], radius = 0.13) {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 220, radius, 20);
  const n = geo.index!.count;
  const mesh = new THREE.Mesh(geo, pasteMat());
  mesh.castShadow = mesh.receiveShadow = true;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.03, 24, 16), mesh.material);
  tip.castShadow = true;
  const curve = new THREE.CatmullRomCurve3(points);
  const group = new THREE.Group().add(mesh, tip);
  return {
    group,
    grow: (p: number) => {
      const rings = Math.max(1, Math.floor(p * 220));
      geo.setDrawRange(0, Math.min(n, rings * 20 * 6));
      tip.position.copy(curve.getPoint(rings / 220));
    },
  };
}

export function pasteSwirl() {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 150; i++) {
    const s = i / 150, a = s * Math.PI * 7.2, r = 0.95 * Math.pow(1 - s, 0.8);
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0.2 + s * 0.95 + (s > 0.95 ? (s - 0.95) * 5 : 0), Math.sin(a) * r));
  }
  return pasteRope(pts, 0.235);
}

export function tawa() {
  const iron = new THREE.MeshStandardMaterial({ map: ironTexture(), metalness: 0.55, roughness: 0.52, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.38, 0.09, 96), iron);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.05, 14, 96), iron);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  const handle = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.07, 0.2, 4, 0.03), iron);
  handle.position.set(1.95, 0.14, 0.75);
  handle.rotation.set(0, -0.36, 0.09);
  g.add(pan, rim, handle);

  const geo = new THREE.CylinderGeometry(1.08, 1.08, 0.05, 96, 1);
  const top = new THREE.CircleGeometry(1.08, 96);
  // Puffed, uneven surface.
  const disc = new THREE.RingGeometry(0.001, 1.08, 96, 24);
  const p = disc.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) / 1.08;
    const a = Math.atan2(y, x), wob = 1 + 0.025 * Math.sin(a * 5) + 0.015 * Math.sin(a * 9 + 1);
    p.setXYZ(i, x * wob, y * wob, (1 - r ** 4) * (0.1 + 0.05 * Math.sin(x * 5 + 1) * Math.cos(y * 4) + 0.08 * Math.exp(-((x - 0.3) ** 2 + (y - 0.2) ** 2) * 6)));
  }
  disc.computeVertexNormals();
  top.dispose();
  geo.dispose();
  const roti = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ map: rotiTexture(), roughness: 0.88, side: THREE.DoubleSide }));
  roti.rotation.x = -Math.PI / 2;
  roti.position.y = 0.075;
  g.add(roti);
  return { group: shadowed(g), roti };
}

/** Gas burner with a ring of blue flames. */
export function burner() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: "#26262a", metalness: 0.6, roughness: 0.5 });
  const plate = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.24, 3.6, 5, 0.08), steel("#c9c8c4"));
  plate.position.y = 0.12;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 64), new THREE.MeshStandardMaterial({ color: "#a98444", metalness: 0.9, roughness: 0.4 }));
  head.position.y = 0.42;
  g.add(plate, head);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.09, 0.1, 3, 0.03), dark);
    arm.position.set(Math.cos(a) * 1.12, 0.96, Math.sin(a) * 1.12);
    arm.rotation.y = -a;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), dark);
    leg.position.set(Math.cos(a) * 1.45, 0.6, Math.sin(a) * 1.45);
    g.add(arm, leg);
  }
  shadowed(g);
  const flames: THREE.Mesh[] = [];
  const outer = new THREE.MeshBasicMaterial({ color: "#2f7dff", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const inner = new THREE.MeshBasicMaterial({ color: "#a8dcff", transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    for (const [m, r, h] of [[outer, 0.085, 0.46], [inner, 0.04, 0.22]] as const) {
      const geo = new THREE.LatheGeometry(V2([[0.3 * r, 0], [r, h * 0.22], [r * 0.75, h * 0.55], [0, h]]), 12);
      const f = new THREE.Mesh(geo, m);
      f.position.set(Math.cos(a) * 0.68, 0.46, Math.sin(a) * 0.68);
      f.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75);
      f.userData.i = i;
      flames.push(f);
      g.add(f);
    }
  }
  const glow = new THREE.PointLight("#4d8dff", 9, 5);
  glow.position.y = 0.75;
  g.add(glow);
  return {
    group: g,
    flicker: (frame: number) => {
      for (const f of flames) f.scale.y = 0.88 + 0.16 * Math.sin(frame * 0.9 + f.userData.i * 2.1) + 0.07 * Math.sin(frame * 2.1 + f.userData.i);
      glow.intensity = 9 + Math.sin(frame * 1.3) * 1.2;
    },
  };
}

export function smoke(count: number, color: string, seed: string) {
  const r = rng(seed), map = puff(), g = new THREE.Group();
  const parts = Array.from({ length: count }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0 }));
    g.add(s);
    return { s, off: r(), x: (r() - 0.5) * 1.5, z: (r() - 0.5) * 0.9, k: r() * 6 };
  });
  return {
    group: g,
    drift: (frame: number, strength = 0.2) => {
      for (const p of parts) {
        const t = (frame / 62 + p.off) % 1;
        p.s.position.set(p.x + Math.sin(t * 4 + p.k) * 0.24, t * 2.5, p.z);
        p.s.scale.setScalar(0.4 + t * 1.5);
        p.s.material.opacity = Math.sin(t * Math.PI) * strength;
      }
    },
  };
}

/** Ribbed cutting-chai glass. */
export function chaiGlass() {
  const outer = new THREE.LatheGeometry(V2([[0, 0], [0.4, 0], [0.43, 0.05], [0.58, 1.3], [0.55, 1.3], [0.4, 0.1], [0, 0.1]]), 120);
  const p = outer.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 0.41 || y > 1.02) continue;
    const k = 1 + 0.035 * Math.cos(Math.atan2(z, x) * 12);
    p.setXYZ(i, x * k, y, z * k);
  }
  outer.computeVertexNormals();
  const glass = new THREE.Mesh(outer, new THREE.MeshPhysicalMaterial({ color: "#f3fbf8", transparent: true, opacity: 0.3, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false }));
  glass.castShadow = true;
  return glass;
}

export const chaiMat = () => new THREE.MeshPhysicalMaterial({ color: "#a65a22", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });

export function puddle(seed: string) {
  const r = rng(seed), k = Array.from({ length: 5 }, () => r() * 6.28);
  const g = new THREE.SphereGeometry(1, 128, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const w = 1 + 0.11 * Math.sin(a * 2 + k[0]!) + 0.09 * Math.sin(a * 3 + k[1]!) + 0.05 * Math.sin(a * 5 + k[2]!) + 0.03 * Math.sin(a * 8 + k[3]!);
    p.setXYZ(i, x * w, Math.min(y, 0.55) * 0.09, z * w * 0.72);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, chaiMat());
  m.receiveShadow = true;
  return m;
}

export function katori(mat = steel()) {
  return shadowed(lathe([[0, 0.02], [0.3, 0.02], [0.34, 0.05], [0.5, 0.42], [0.53, 0.44], [0.53, 0.46], [0.49, 0.46], [0.32, 0.08], [0, 0.07]], mat));
}

export function mound(color: string, seed: string, radius = 0.45, h = 0.3) {
  const g = new THREE.SphereGeometry(radius, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const r = rng(seed), a = r() * 6, b = r() * 6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), n = 1 + 0.12 * Math.sin(x * 11 + a) * Math.cos(z * 9 + b);
    p.setY(i, Math.pow(p.getY(i) / radius, 1.35) * h * n);
  }
  g.computeVertexNormals();
  const map = powder(color, seed);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 1 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** The channel's recurring object: an open steel masala dabba. */
export function masalaDabba() {
  const g = new THREE.Group(), s = steel();
  g.add(shadowed(lathe([[0, 0.02], [1.55, 0.02], [1.6, 0.07], [1.6, 0.66], [1.64, 0.68], [1.64, 0.71], [1.56, 0.71], [1.56, 0.1], [0, 0.08]], s, 128)));
  const spices = ["#d9920f", "#9c1f10", "#6b4423", "#a8894f", "#2b1d14", "#c25a1a", "#7f7a35"];
  spices.forEach((c, i) => {
    const a = (i / 6) * Math.PI * 2;
    const k = new THREE.Group().add(katori(s), Object.assign(mound(c, `sp${i}`, 0.44, 0.22)));
    k.children[1]!.position.y = 0.3;
    k.position.set(i === 6 ? 0 : Math.cos(a) * 1.03, 0.1, i === 6 ? 0 : Math.sin(a) * 1.03);
    k.scale.setScalar(0.93);
    g.add(k);
  });
  return g;
}

export function stethoscope() {
  const g = new THREE.Group();
  const rubber = new THREE.MeshStandardMaterial({ color: "#15181c", roughness: 0.42 });
  const metal = steel("#e4e4e2");
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, r, 16), m);
  g.add(tube([v(0.15, 1.1, 1.72), v(-0.3, 0.42, 1.86), v(-1.2, 0.12, 2.0), v(-1.95, 0.12, 1.4), v(-1.95, 0.5, 0.4), v(-1.6, 0.95, -0.25), v(-0.9, 0.98, -0.6)], 0.075, rubber));
  g.add(tube([v(-0.9, 0.98, -0.6), v(-0.2, 1.3, -0.95), v(0.3, 2.0, -1.0), v(0.2, 2.55, -0.95)], 0.05, metal));
  g.add(tube([v(-0.9, 0.98, -0.6), v(-0.95, 1.5, -1.0), v(-0.95, 2.1, -1.05), v(-0.6, 2.6, -0.95)], 0.05, metal));
  for (const p of [v(0.17, 2.6, -0.94), v(-0.57, 2.64, -0.94)]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), rubber);
    b.position.copy(p);
    g.add(b);
  }
  const chest = new THREE.Group().add(
    lathe([[0, 0.13], [0.3, 0.12], [0.43, 0.06], [0.46, 0], [0.46, -0.05], [0, -0.05]], metal),
    new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.02, 64), new THREE.MeshStandardMaterial({ color: "#f2eee4", roughness: 0.5 })),
  );
  chest.children[1]!.position.y = -0.055;
  chest.rotation.x = -Math.PI / 2 + 0.25; // diaphragm towards the camera
  chest.position.set(0.15, 1.1, 1.8);
  g.add(chest);
  return shadowed(g);
}

export function oilBottle() {
  const g = new THREE.Group();
  const oil = lathe([[0, 0.05], [0.36, 0.05], [0.4, 0.1], [0.4, 1.0], [0.3, 1.2], [0, 1.2]], new THREE.MeshPhysicalMaterial({ color: "#d99a12", roughness: 0.1, clearcoat: 1, emissive: "#7a4a00", emissiveIntensity: 0.35 }));
  const shell = lathe([[0, 0], [0.4, 0], [0.45, 0.06], [0.45, 1.04], [0.4, 1.17], [0.18, 1.42], [0.17, 1.6]], new THREE.MeshPhysicalMaterial({ color: "#fff6d8", transparent: true, opacity: 0.24, roughness: 0.05, clearcoat: 1, envMapIntensity: 2, depthWrite: false }));
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.456, 0.456, 0.56, 96, 1, true), new THREE.MeshStandardMaterial({ map: oilLabel(), roughness: 0.65 }));
  label.position.y = 0.56;
  label.rotation.y = Math.PI / 2;
  const cap = lathe([[0, 0.3], [0.2, 0.3], [0.22, 0.27], [0.22, 0], [0, 0]], new THREE.MeshStandardMaterial({ color: "#1d6b2c", roughness: 0.4 }));
  cap.position.y = 1.5;
  g.add(oil, label, cap, shell);
  return shadowed(g);
}

export function iceCubes() {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: "#cfeaf5", transparent: true, opacity: 0.56, roughness: 0.09, clearcoat: 1, envMapIntensity: 2.2 });
  const core = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.42, roughness: 1 });
  const at: [number, number, number, number, number][] = [[-0.36, 0.3, 0.2, 0.2, 0], [0.36, 0.3, 0.1, -0.4, 0], [-0.02, 0.29, -0.42, 0.7, 0], [0.02, 0.83, -0.02, 0.5, 0.22]];
  at.forEach(([x, y, z, ry, rz], i) => {
    const c = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.56, 0.58, 6, 0.09), mat);
    const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 + i * 0.012, 1), core);
    c.add(inner);
    c.position.set(x, y, z);
    c.rotation.set(rz, ry, rz);
    c.castShadow = true;
    g.add(c);
  });
  const water = puddle("melt");
  water.material = new THREE.MeshPhysicalMaterial({ color: "#a9c4cc", transparent: true, opacity: 0.32, roughness: 0.03, clearcoat: 1 });
  water.scale.set(0.92, 0.6, 0.95);
  g.add(water);
  return g;
}
