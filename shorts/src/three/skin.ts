import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { pasteZigzag, puddle, shadowed, smoke, steel } from "./props";
import { blotch, canvasTexture, puff, rng } from "./textures";

// A block of skin cut like a slice of cake. Heights are not to scale: the outer layer is far thinner in life.
const W = 3.1, D = 2.2;
type Surface = (x: number, z: number) => number;
const fatTop: Surface = (x, z) => 0.95 + 0.07 * Math.sin(x * 3.1 + 0.6) + 0.05 * Math.sin(z * 4 + x * 1.7);
/** Wavy ridges where the outer layer grips the one below. */
const dermisTop: Surface = (x, z) => 2.0 + 0.045 * Math.sin(x * 15) * Math.cos(z * 9) + 0.03 * Math.sin(x * 2 + z);
const skinTop: Surface = (x, z) => 2.24 + 0.035 * Math.sin(x * 2.2 + 0.4) + 0.025 * Math.sin(z * 3);

/** Solid between two surfaces. UVs run 0..1 across each face, so face textures line up. */
function slab(bottom: Surface, top: Surface, mats: { side: THREE.Material; right?: THREE.Material; top: THREE.Material }) {
  const face = (nu: number, nv: number, at: (u: number, v: number) => [number, number, number], mat: THREE.Material) => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) + 0.5, p.getY(i) + 0.5));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  };
  const mix = (x: number, z: number, v: number) => bottom(x, z) + (top(x, z) - bottom(x, z)) * v;
  // Uneven cut. Depends on position only, so stacked layers meet without gaps.
  const wob = (a: number, y: number) => 0.007 * Math.sin(a * 9 + y * 7) + 0.005 * Math.sin(a * 23 - y * 13);
  const g = new THREE.Group();
  g.add(
    face(180, 40, (u, v) => { const x = (u - 0.5) * W; const y = mix(x, D / 2, v); return [x, y, D / 2 + wob(x, y)]; }, mats.side),
    face(120, 40, (u, v) => { const z = (0.5 - u) * D; const y = mix(W / 2, z, v); return [W / 2 + wob(z, y), y, z]; }, mats.right ?? mats.side),
    face(120, 40, (u, v) => { const z = (u - 0.5) * D; return [-W / 2, mix(-W / 2, z, v), z]; }, mats.side),
    face(180, 120, (u, v) => { const x = (u - 0.5) * (W + 0.03), z = (0.5 - v) * (D + 0.03); return [x, top(x, z), z]; }, mats.top),
  );
  return shadowed(g);
}

const dermisTexture = () =>
  canvasTexture(1536, 512, (c) => {
    const r = rng("dermis");
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#a92f2a");
    g.addColorStop(1, "#c96a64");
    c.fillStyle = g;
    c.fillRect(0, 0, 1536, 512);
    // Collagen: wavy bundles, light on dark.
    for (let i = 0; i < 900; i++) {
      const x = r() * 1536, y = r() * 512, l = 40 + r() * 130, a = (r() - 0.5) * 0.7;
      c.strokeStyle = r() > 0.5 ? `rgba(255,205,190,${0.1 + r() * 0.24})` : `rgba(110,16,20,${0.1 + r() * 0.26})`;
      c.lineWidth = 1 + r() * 4;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + l * 0.3, y + a * l - 12, x + l * 0.6, y + a * l + 14, x + l, y + a * l);
      c.stroke();
    }
    for (let i = 0; i < 200; i++) blotch(c, r() * 1536, r() * 512, 6 + r() * 22, "120,12,18", 0.3);
  });

/** Heat pooled just under the surface. */
const heatTexture = () =>
  canvasTexture(768, 256, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 768, 256);
    c.globalCompositeOperation = "lighter";
    c.save();
    c.scale(1, 0.62);
    blotch(c, 384, 40, 350, "190,20,0", 0.9);
    blotch(c, 384, 20, 230, "235,70,0", 0.8);
    blotch(c, 384, 0, 120, "255,120,20", 0.55);
    c.restore();
  });

const skinTexture = () =>
  canvasTexture(1024, 768, (c) => {
    const r = rng("skin");
    c.fillStyle = "#b9794f";
    c.fillRect(0, 0, 1024, 768);
    for (let i = 0; i < 260; i++) blotch(c, r() * 1024, r() * 768, 30 + r() * 80, r() > 0.5 ? "214,150,108" : "140,78,46", 0.16);
    for (let i = 0; i < 7; i++) blotch(c, 512 + (r() - 0.5) * 220, 400 + (r() - 0.5) * 140, 230 + r() * 110, "200,24,18", 0.42);
    // Fine criss-cross furrows and pores.
    for (let i = 0; i < 1700; i++) {
      const x = r() * 1024, y = r() * 768, a = (r() > 0.5 ? 0.6 : -0.7) + (r() - 0.5) * 0.4, l = 14 + r() * 26;
      c.strokeStyle = "rgba(95,45,25,.3)";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
    for (let i = 0; i < 700; i++) blotch(c, r() * 1024, r() * 768, 3.5, "70,28,16", 0.6);
  });

export function skinBlock() {
  const g = new THREE.Group();
  const r = rng("skinblock");
  const wet = { roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.28 };

  const fatMat = new THREE.MeshPhysicalMaterial({ color: "#c98a24", ...wet });
  g.add(slab(() => 0, fatTop, { side: fatMat, top: fatMat }));
  // Fat cells bulging from the two cut faces.
  const cellMat = new THREE.MeshPhysicalMaterial({ color: "#e8b040", roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const spots: THREE.Matrix4[] = [];
  const tints: THREE.Color[] = [];
  for (const [len, front] of [[W, true], [D, false]] as const) {
    for (let y = 0.1; y < 0.98; y += 0.155) {
      for (let s = -len / 2 + 0.1; s < len / 2 - 0.04; s += 0.185) {
        const a = s + (r() - 0.5) * 0.1 + (Math.round(y / 0.155) % 2) * 0.07, b = y + (r() - 0.5) * 0.06, k = 0.088 + r() * 0.036;
        const x = front ? a : W / 2, z = front ? D / 2 : a;
        if (Math.abs(a) > len / 2 - 0.07 || b + k * 0.8 > fatTop(x, z)) continue;
        spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x, b, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)), new THREE.Vector3(front ? k * 1.12 : k * 0.62, k * (0.85 + r() * 0.25), front ? k * 0.62 : k * 1.12)));
        tints.push(new THREE.Color().setHSL(0.105 + r() * 0.022, 0.85, 0.6 + r() * 0.2));
      }
    }
  }
  const cells = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), cellMat, spots.length);
  spots.forEach((m, i) => { cells.setMatrixAt(i, m); cells.setColorAt(i, tints[i]!); });
  cells.castShadow = cells.receiveShadow = true;
  g.add(cells);

  const tissue = dermisTexture();
  const dermis = new THREE.MeshPhysicalMaterial({ map: tissue, bumpMap: tissue, bumpScale: 3, ...wet, emissive: "#ffffff", emissiveMap: heatTexture(), emissiveIntensity: 1 });
  const dermisRight = new THREE.MeshPhysicalMaterial({ map: tissue, bumpMap: tissue, bumpScale: 3, ...wet, emissive: "#5a0c02", emissiveIntensity: 0.5 });
  g.add(slab(fatTop, dermisTop, { side: dermis, right: dermisRight, top: dermis }));

  const skin = skinTexture();
  const cut = new THREE.MeshPhysicalMaterial({ color: "#d99a72", roughness: 0.5, clearcoat: 0.25, emissive: "#a02808", emissiveIntensity: 0.25 });
  g.add(slab(dermisTop, skinTop, { side: cut, top: new THREE.MeshPhysicalMaterial({ map: skin, bumpMap: skin, bumpScale: 2.2, roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.5 }) }));

  // Vessels half sunk into the front face, branching upwards.
  const vessel = (pts: [number, number][], rad: number, color: string) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, D / 2 + 0.005)));
    g.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, rad, 14), new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 0.8 }))));
  };
  vessel([[-1.54, 1.16], [-0.9, 1.24], [-0.2, 1.13], [0.6, 1.24], [1.54, 1.15]], 0.052, "#a80f16");
  vessel([[-1.54, 1.3], [-0.8, 1.38], [0, 1.28], [0.8, 1.38], [1.54, 1.29]], 0.046, "#2b4a96");
  for (const [x, s, c] of [[-1.05, 1, "#a80f16"], [-0.35, -1, "#a80f16"], [0.5, 1, "#a80f16"], [1.1, -1, "#a80f16"], [-0.75, -1, "#2b4a96"], [0.85, 1, "#2b4a96"]] as const)
    vessel([[x, c === "#a80f16" ? 1.19 : 1.34], [x + 0.05 * s, 1.52], [x + 0.13 * s, 1.72], [x + 0.08 * s, 1.88]], 0.021, c);

  // Hairs: root in the cut face, shaft through the top.
  for (const x of [-1.28, 1.3]) {
    const curve = new THREE.CatmullRomCurve3([[x, 1.42, D / 2 + 0.02], [x + 0.05, 1.9, D / 2 + 0.022], [x + 0.12, 2.32, D / 2 + 0.02], [x + 0.3, 2.85, D / 2 - 0.1]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#e9b7a0", roughness: 0.35, clearcoat: 0.5 }));
    bulb.position.set(x, 1.42, D / 2);
    bulb.scale.set(1, 1.35, 0.7);
    g.add(shadowed(bulb), shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.017, 10), new THREE.MeshStandardMaterial({ color: "#1a1210", roughness: 0.5 }))));
  }

  // Toothpaste sealing the burn.
  const paste = pasteZigzag(), smear = puddle("smear"), pasteAll = new THREE.Group();
  smear.material = new THREE.MeshPhysicalMaterial({ color: "#eef6f2", roughness: 0.35, clearcoat: 0.5 });
  smear.position.y = 0.05;
  paste.group.scale.set(0.94, 0.95, 1.12);
  pasteAll.add(paste.group, smear);
  pasteAll.position.set(0, 2.2, 0.15);
  g.add(pasteAll);

  // Heat trying to get out: glowing motes rise, meet the sealed surface, and are turned back down.
  const spark = puff();
  const motes = Array.from({ length: 34 }, () => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: "#ffb040", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(m);
    return { m, x: (r() - 0.5) * 1.5, off: r(), dir: r() > 0.5 ? 1 : -1, size: 0.07 + r() * 0.1 };
  });

  // Tap, and water running over the top and down the cut face.
  const chrome = steel("#e6e6e4"), tap = new THREE.Group();
  const spout = new THREE.CatmullRomCurve3([[1.5, 1.9, -0.5], [0.9, 2.0, -0.3], [0.25, 1.92, 0], [0, 1.6, 0.1], [0, 1.35, 0.1]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.2, 40), chrome);
  nose.position.set(0, 1.32, 0.1);
  tap.add(new THREE.Mesh(new THREE.TubeGeometry(spout, 80, 0.14, 24), chrome), nose);
  tap.position.set(0, 1.7, 0.1);
  g.add(shadowed(tap));
  const ripple = canvasTexture(256, 256, (c) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++) {
      c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.5})` : `rgba(0,0,0,${r() * 0.4})`;
      c.fillRect(r() * 256, r() * 256, 2 + r() * 9, 30 + r() * 90);
    }
  }, [1, 1]);
  ripple.colorSpace = THREE.NoColorSpace;
  const water = new THREE.MeshPhysicalMaterial({ color: "#bfe6f7", transparent: true, opacity: 0.42, roughness: 0.06, clearcoat: 1, envMapIntensity: 2, bumpMap: ripple, bumpScale: 5, depthWrite: false, side: THREE.DoubleSide });
  // Running film: almost no colour of its own, mostly highlights, so the tissue shows through.
  const film = new THREE.MeshPhysicalMaterial({ color: "#3d7f96", transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 3.5, bumpMap: ripple, bumpScale: 9, depthWrite: false });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 1, 32, 20, true), water);
  const sheet = puddle("sheet");
  sheet.material = film;
  sheet.position.set(0, 2.27, 0.2);
  const fall = new THREE.PlaneGeometry(1.9, 1, 60, 40);
  const curtain = new THREE.Mesh(fall, film);
  curtain.position.z = D / 2 + 0.09;
  g.add(stream, sheet, curtain);
  const drops = Array.from({ length: 22 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.022 + (i % 4) * 0.009, 12, 8), water);
    g.add(d);
    return { d, a: r() * Math.PI * 2, v: 0.5 + r() * 0.8, off: r() };
  });
  const steam = smoke(12, "#ffffff", "steam");
  steam.group.position.set(0, 2.3, 0.2);
  g.add(steam.group);

  // Display base, so it reads as a museum model.
  const base = new THREE.Mesh(new RoundedBoxGeometry(W + 0.5, 0.26, D + 0.5, 6, 0.06), new THREE.MeshPhysicalMaterial({ color: "#3b2216", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  base.position.y = -0.13;
  g.add(shadowed(base));

  const glow = new THREE.PointLight("#ff4a0c", 1.6, 2.6);
  glow.position.set(0, 1.9, D / 2 + 0.55);
  g.add(glow);

  return {
    group: g,
    paste: (grow: number, away: number) => {
      paste.grow(Math.max(0.01, grow));
      smear.scale.set(0.95 * Math.max(0.01, grow), 0.8, 0.95 * Math.max(0.01, grow));
      smear.position.x = -0.95 * (1 - grow);
      pasteAll.visible = grow > 0 && away < 1;
      pasteAll.position.set(-3.4 * away, 2.2 + 1.1 * Math.sin(away * Math.PI * 0.5), 0.15);
      pasteAll.rotation.z = 0.5 * away;
    },
    motes: (frame: number, strength: number) => {
      for (const { m, x, off, dir, size } of motes) {
        const t = (frame / 54 + off) % 1, up = Math.min(1, t / 0.55), down = Math.max(0, (t - 0.55) / 0.45);
        m.position.set(x + dir * down * 0.45 + 0.03 * Math.sin(frame * 0.3 + off * 20), 1.25 + 0.66 * Math.sin((up * Math.PI) / 2) - 0.4 * down * down, D / 2 + 0.09);
        m.scale.setScalar(size * (1 + 0.5 * Math.sin(t * Math.PI)));
        m.material.opacity = strength * Math.sin(t * Math.PI);
      }
    },
    /** flow 0..1 turns the tap on; tapIn 0..1 lowers it into the picture. */
    water: (frame: number, tapIn: number, flow: number) => {
      tap.visible = tapIn > 0;
      tap.position.y = 1.7 + (1 - tapIn) * 2.8;
      const fallLen = Math.min(1, flow * 4), spread = Math.min(1, Math.max(0, flow * 1.6 - 0.35)), over = Math.min(1, Math.max(0, flow * 1.8 - 0.8));
      ripple.offset.y = frame * 0.09;
      stream.visible = flow > 0;
      stream.scale.set(1 + 0.05 * Math.sin(frame * 1.3), 0.72 * fallLen + 0.001, 1 + 0.05 * Math.cos(frame * 1.1));
      stream.position.set(0, 2.95 - 0.36 * fallLen, 0.2);
      sheet.visible = spread > 0;
      sheet.scale.set(1.2 * spread + 0.001, 1, 1.18 * spread + 0.001);
      curtain.visible = over > 0;
      const p = fall.attributes.position as THREE.BufferAttribute, len = 2.2 * over;
      for (let i = 0; i < p.count; i++) {
        const u = (i % 61) / 60, v = Math.floor(i / 61) / 40, x = (u - 0.5) * (1.9 - 0.35 * v);
        const edge = 0.62 + 0.38 * Math.sin(u * 23 + 2) * Math.sin(u * 7 + 0.6);
        p.setXYZ(i, x, 2.27 - v * len * edge, 0.045 * Math.sin(u * 34 + Math.sin(v * 6 - frame * 0.35) * 0.9) - 0.05 * (1 - Math.min(1, v * 8)));
      }
      p.needsUpdate = true;
      fall.computeVertexNormals();
      for (const { d, a, v, off } of drops) {
        const t = (frame / 17 + off) % 1;
        d.visible = spread > 0.1;
        d.position.set(Math.cos(a) * v * t * 0.8, 2.3 + 1.1 * t - 1.35 * t * t, 0.2 + Math.sin(a) * v * t * 0.8);
      }
    },
    steam: (frame: number, strength: number) => steam.drift(frame, strength),
    /** 1 = hot, 0 = cooled. */
    heat: (h: number) => {
      dermis.color.setRGB(0.72 + 0.28 * h, 0.86 + 0.14 * h, 1);
      dermis.emissiveIntensity = h;
      dermisRight.emissiveIntensity = 0.5 * h;
      cut.emissiveIntensity = 0.25 * h;
      glow.intensity = 1.6 * h;
    },
  };
}
