import * as THREE from "three";
import { Easing, interpolate, spring } from "remotion";
import { burner, chaiGlass, chaiMat, iceCubes, katori, masalaDabba, mound, oilBottle, pasteRope, puddle, smoke, stethoscope, tawa, toothpasteTube } from "./props";

import { cricketVisuals } from "./cricket-visuals";
import { kitchen } from "./set";
import { skinBlock } from "./skin";

export interface Ctx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}
export type Visual = (c: Ctx) => (frame: number) => void;

const fps = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (f: number, a: number, b: number, from = 0, to = 1, easing = Easing.inOut(Easing.cubic)) => interpolate(f, [a, b], [from, to], { ...clamp, easing });
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const look = (c: THREE.PerspectiveCamera, p: THREE.Vector3, t: THREE.Vector3) => {
  c.position.copy(p);
  c.lookAt(t);
};

/** Tube held at an angle, paste falling in a coil on the counter. */
const tubeSet = (scene: THREE.Object3D) => {
  const tube = toothpasteTube();
  tube.scale.setScalar(0.82);
  tube.position.set(0.45, 1.2, 0);
  tube.rotation.set(0.12, 0.2, -0.56);
  tube.updateMatrixWorld();
  const mouth = tube.localToWorld(v(0.42, 0, 0));
  const pts = [mouth, mouth.clone().add(v(0.09, -0.14, 0)), v(mouth.x + 0.13, mouth.y * 0.55, 0.02)];
  for (let i = 0; i <= 44; i++) {
    const s = i / 44, a = s * Math.PI * 5.2;
    const r = 0.3 * (1 - s * 0.4);
    pts.push(v(mouth.x + 0.1 + Math.cos(a) * r, 0.13 + s * 0.24, Math.sin(a) * r + 0.05));
  }
  const paste = pasteRope(pts, 0.125);
  scene.add(tube, paste.group);
  return { tube, paste };
};

/** Puts props inside the cut-open kitchen and frames it the same way in every scene. */
const inKitchen = ({ scene, camera }: Ctx, accent: string) => {
  const k = kitchen(accent);
  scene.add(k.group);
  return {
    floor: k.floor,
    /** Slow orbit; `near` moves in, `tilt` raises the camera. */
    shoot: (f: number, near = 0, tilt = 0) => {
      const a = -0.1 + f * 0.0028, d = 10.9 - near - f * 0.012;
      look(camera, v(Math.sin(a) * d, 4.3 + tilt, Math.cos(a) * d), v(0, 1.05, 0));
    },
  };
};

const tube: Visual = (c) => {
  const k = inKitchen(c, "#2f7f79"), prop = new THREE.Group(), { tube, paste } = tubeSet(prop);
  prop.scale.setScalar(0.86);
  prop.position.set(0.25, 0, 0.45);
  k.floor.add(prop);
  const y0 = tube.position.y;
  return (f) => {
    const drop = spring({ frame: f, fps, config: { damping: 16, stiffness: 130 } });
    tube.position.y = y0 + (1 - drop) * 2.2;
    paste.group.visible = f > 12;
    paste.grow(ramp(f, 12, 64, 0, 1, Easing.linear));
    k.shoot(f);
  };
};

const tubeStop: Visual = (c) => {
  const k = inKitchen(c, "#a8322a"), prop = new THREE.Group(), { paste } = tubeSet(prop);
  prop.scale.setScalar(0.86);
  prop.position.set(0.25, 0, 0.45);
  k.floor.add(prop);
  paste.grow(1);
  return (f) => k.shoot(f + 40, 0.9);
};

/** The cut block of skin, shared by the "mistake" beat and the full explanation. */
const skinModel = ({ scene }: Ctx) => {
  const s = skinBlock();
  s.group.position.y = 0.17;
  s.group.rotation.y = -0.5;
  s.group.scale.setScalar(0.64);
  scene.add(s.group);
  return s;
};

const mistake: Visual = (c) => {
  const s = skinModel(c);
  s.water(0, 0, 0);
  s.steam(0, 0);
  return (f) => {
    s.paste(ramp(f, 2, 26, 0, 1, Easing.linear), 0);
    s.motes(f, 0);
    s.heat(0.75 + 0.15 * Math.sin(f * 0.25));
    look(c.camera, v(0.4, 5.4, 9.2 - f * 0.014), v(0, 1.0, 0));
  };
};

/** Heat held in by the paste, then carried off by running water. */
const skin: Visual = (c) => {
  const s = skinModel(c);
  return (f) => {
    const cool = ramp(f, 128, 200);
    s.paste(1, ramp(f, 92, 108, 0, 1, Easing.in(Easing.cubic)));
    s.heat((1 + 0.18 * Math.sin(f * 0.22)) * (1 - cool));
    s.motes(f, 0.95 * ramp(f, 4, 22) * (1 - cool));
    s.water(f, ramp(f, 100, 116, 0, 1, Easing.out(Easing.cubic)), ramp(f, 116, 150, 0, 1, Easing.linear));
    s.steam(f, 0.34 * ramp(f, 122, 134) * (1 - 0.8 * ramp(f, 180, 214)));
    const a = -0.12 + f * 0.0016;
    look(c.camera, v(Math.sin(a) * 10.4, 4.5, Math.cos(a) * 10.4 - f * 0.004), v(0, 1.0, 0));
  };
};

const tawaScene: Visual = (c) => {
  const k = inKitchen(c, "#c0562a"), prop = new THREE.Group(), b = burner(), t = tawa(), sm = smoke(12, "#f2e8da", "tawa");
  t.group.position.y = 1.07;
  sm.group.position.y = 1.2;
  prop.add(b.group, t.group, sm.group);
  prop.scale.setScalar(0.6);
  prop.position.set(-0.25, 0, 0.25);
  k.floor.add(prop);
  return (f) => {
    b.flicker(f);
    sm.drift(f + 40, 0.3);
    t.roti.scale.z = 1 + ramp(f, 8, 55, 0, 0.9);
    k.shoot(f, 0.5, 0.5);
  };
};

const chai: Visual = (c) => {
  const k = inKitchen(c, "#2d6391"), prop = new THREE.Group(), pivot = new THREE.Group(), glass = chaiGlass(), sm = smoke(9, "#ffffff", "chai");
  glass.position.x = -0.43;
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.41, 1.0, 64), chaiMat());
  fluid.position.set(-0.43, 0.6, 0);
  pivot.add(glass, fluid);
  pivot.position.x = -0.35;
  pivot.scale.setScalar(1.35);
  const pool = puddle("spill");
  pool.position.set(0.75, 0.002, 0.25);
  const drops = Array.from({ length: 16 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 4) * 0.016, 18, 12), pool.material);
    d.castShadow = true;
    prop.add(d);
    return d;
  });
  sm.group.position.set(0.6, 0.1, 0);
  prop.add(pivot, pool, sm.group);
  prop.scale.setScalar(0.74);
  prop.position.set(-0.55, 0, 0.3);
  k.floor.add(prop);
  return (f) => {
    const tip = ramp(f, 5, 16, 0, 1, Easing.in(Easing.quad));
    const settle = f > 16 ? Math.sin((f - 16) * 0.9) * 0.07 * Math.exp(-(f - 16) * 0.16) : 0;
    pivot.rotation.z = -tip * 1.49 + Math.abs(settle);
    const left = 1 - ramp(f, 10, 18, 0, 0.97);
    fluid.visible = left > 0.05;
    fluid.scale.set(0.96, left, 0.96);
    fluid.position.y = 0.1 + 0.5 * left;
    const grow = ramp(f, 13, 46, 0.001, 1, Easing.out(Easing.cubic));
    pool.scale.set(1.3 * grow, 1, 1.3 * grow);
    pool.position.x = 0.8 + 0.3 * grow;
    drops.forEach((d, i) => {
      const t = Math.max(0, f - 14) / fps, a = -1.1 + (i / 15) * 2.2, s = 1.6 + ((i * 7) % 5) * 0.35;
      d.visible = f >= 14;
      d.position.set(1.1 + Math.cos(a) * s * Math.min(t, 0.45), Math.max(0.02, 0.3 + (2 + ((i * 3) % 4) * 0.5) * t - 7 * t * t), Math.sin(a) * s * Math.min(t, 0.45) + 0.2);
    });
    sm.drift(f, 0.3 * ramp(f, 14, 26));
    k.shoot(f, 0.5, 0.3);
  };
};

const doctor: Visual = (c) => {
  const k = inKitchen(c, "#2f7f79"), prop = new THREE.Group().add(masalaDabba(), stethoscope());
  prop.scale.setScalar(0.62);
  prop.position.set(-0.1, 0, 0.2);
  k.floor.add(prop);
  return (f) => {
    prop.rotation.y = -0.6 + f * 0.006;
    k.shoot(f, 0.5, 0.7);
  };
};

const remedies: Visual = (c) => {
  const k = inKitchen(c, "#c0562a"), t = toothpasteTube(), tubeG = new THREE.Group().add(t);
  t.scale.setScalar(0.42);
  t.rotation.set(0.2, 0.22, 0.1);
  t.position.set(0.6, 0.22, 0);
  const haldi = new THREE.Group().add(katori(), mound("#c97f04", "haldi", 0.46, 0.34));
  haldi.children[1]!.position.y = 0.32;
  const oil = oilBottle(), ice = iceCubes();
  oil.scale.setScalar(0.78);
  ice.scale.setScalar(0.72);
  const items: [THREE.Object3D, number, number, number][] = [
    [tubeG, -1.05, 0.95, 8],
    [haldi, -0.75, -0.35, 30],
    [oil, 0.45, -0.45, 50],
    [ice, 0.85, 0.7, 68],
  ];
  for (const [o, x, z] of items) {
    o.position.set(x, 0, z);
    k.floor.add(o);
  }
  return (f) => {
    for (const [o, , , at] of items) {
      o.visible = f >= at - 4;
      o.position.y = interpolate(f, [at - 4, at + 3, at + 6, at + 9], [2.6, 0, 0.1, 0], clamp);
    }
    k.shoot(f, 0.4, 1.1);
  };
};

/** Channel banner: props in a row, with a gap in the middle for the name. */
const banner: Visual = ({ scene, camera }) => {
  const put = (o: THREE.Object3D, x: number, z: number, s: number) => {
    o.position.set(x, 0, z);
    o.scale.setScalar(s);
    scene.add(o);
  };
  const haldi = new THREE.Group().add(katori(), mound("#c97f04", "haldi", 0.46, 0.34));
  haldi.children[1]!.position.y = 0.32;
  const chaiCup = new THREE.Group(), tea = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.39, 1.0, 64), chaiMat());
  tea.position.y = 0.6;
  chaiCup.add(tea, chaiGlass());
  const pan = new THREE.Group(), fire = burner(), t = tawa();
  t.group.position.y = 1.07;
  pan.add(fire.group, t.group);
  fire.flicker(10);
  const dabba = new THREE.Group().add(masalaDabba(), stethoscope());
  put(oilBottle(), -2.85, 0, 0.8);
  put(haldi, -2.15, 0.5, 0.74);
  put(chaiCup, 2.1, 0.4, 0.8);
  put(iceCubes(), 2.85, 0.2, 0.62);
  put(dabba, -5.1, -0.6, 0.72);
  put(pan, 5.3, -0.9, 0.68);
  return () => look(camera, v(0, 2.7, 12.2), v(0, 0.62, 0));
};

export const visuals = {
  ...cricketVisuals,
  banner, skin, tube, tubeStop, mistake, tawa: tawaScene, chai, doctor, remedies } satisfies Record<string, Visual>;
export type VisualName = keyof typeof visuals;
