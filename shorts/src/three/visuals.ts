import * as THREE from "three";
import { Easing, interpolate, spring } from "remotion";
import { burner, chaiGlass, chaiMat, iceCubes, katori, masalaDabba, mound, oilBottle, pasteRope, pasteSwirl, puddle, smoke, stethoscope, tawa, toothpasteTube } from "./props";

interface Ctx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}
type Visual = (c: Ctx) => (frame: number) => void;

const fps = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (f: number, a: number, b: number, from = 0, to = 1, easing = Easing.inOut(Easing.cubic)) => interpolate(f, [a, b], [from, to], { ...clamp, easing });
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const look = (c: THREE.PerspectiveCamera, p: THREE.Vector3, t: THREE.Vector3) => {
  c.position.copy(p);
  c.lookAt(t);
};

/** Tube held at an angle, paste falling in a coil on the counter. */
const tubeSet = (scene: THREE.Scene) => {
  const tube = toothpasteTube();
  tube.scale.setScalar(1.02);
  tube.position.set(0.42, 1.55, 0);
  tube.rotation.set(0.12, 0.18, -0.88);
  const mouth = tube.localToWorld(v(0.42, 0, 0));
  tube.updateMatrixWorld();
  mouth.copy(v(0.42, 0, 0).applyMatrix4(tube.matrixWorld));
  const pts = [mouth, mouth.clone().add(v(0.09, -0.14, 0)), v(mouth.x + 0.13, mouth.y * 0.55, 0.02)];
  for (let i = 0; i <= 44; i++) {
    const s = i / 44, a = s * Math.PI * 5.2;
    const r = 0.36 * (1 - s * 0.4);
    pts.push(v(mouth.x + 0.1 + Math.cos(a) * r, 0.13 + s * 0.24, Math.sin(a) * r + 0.05));
  }
  const paste = pasteRope(pts, 0.125);
  scene.add(tube, paste.group);
  return { tube, paste };
};

const tube: Visual = ({ scene, camera }) => {
  const { tube, paste } = tubeSet(scene);
  const y0 = tube.position.y;
  return (f) => {
    const drop = spring({ frame: f, fps, config: { damping: 16, stiffness: 130 } });
    tube.position.y = y0 + (1 - drop) * 2.2;
    paste.group.visible = f > 12;
    paste.grow(ramp(f, 12, 64, 0, 1, Easing.linear));
    look(camera, v(-0.5 + f * 0.007, 2.9, 11.4 - f * 0.019), v(-0.25, 1.75, 0));
  };
};

const tubeStop: Visual = ({ scene, camera }) => {
  const { paste } = tubeSet(scene);
  paste.grow(1);
  return (f) => look(camera, v(0.1, 2.5, 8.9 - f * 0.008), v(-0.1, 1.75, 0));
};

const blob: Visual = ({ scene, camera }) => {
  const s = pasteSwirl();
  scene.add(s.group);
  s.grow(1);
  return (f) => {
    const a = -0.35 + f * 0.006;
    look(camera, v(Math.sin(a) * 7, 4.4 - f * 0.012, Math.cos(a) * 7), v(0, 0.75, 0));
  };
};

const tawaScene: Visual = ({ scene, camera }) => {
  const b = burner(), t = tawa(), sm = smoke(12, "#e8dccb", "tawa");
  t.group.position.y = 1.07;
  sm.group.position.y = 1.2;
  scene.add(b.group, t.group, sm.group);
  return (f) => {
    b.flicker(f);
    sm.drift(f + 40, 0.17);
    t.roti.scale.z = 1 + ramp(f, 8, 55, 0, 0.9);
    look(camera, v(0.7 - f * 0.011, 4.35, 9.1 - f * 0.016), v(0.15, 1.15, 0));
  };
};

const chai: Visual = ({ scene, camera }) => {
  const pivot = new THREE.Group(), glass = chaiGlass(), sm = smoke(9, "#ffffff", "chai");
  pivot.position.set(-0.35, 0, 0);
  glass.position.x = -0.43;
  pivot.add(glass);
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.41, 1.0, 64), chaiMat());
  fluid.position.set(-0.43, 0.6, 0);
  pivot.add(fluid);
  const pool = puddle("spill");
  pool.position.set(0.75, 0.002, 0.25);
  const drops = Array.from({ length: 16 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 4) * 0.016, 18, 12), pool.material);
    d.castShadow = true;
    scene.add(d);
    return d;
  });
  sm.group.position.set(0.6, 0.1, 0);
  scene.add(pivot, pool, sm.group);
  pivot.scale.setScalar(1.35);
  return (f) => {
    const tip = ramp(f, 3, 13, 0, 1, Easing.in(Easing.quad));
    const settle = f > 13 ? Math.sin((f - 13) * 0.9) * 0.07 * Math.exp(-(f - 13) * 0.16) : 0;
    pivot.rotation.z = -tip * 1.49 + Math.abs(settle);
    pivot.position.y = 0.02 * tip;
    const left = 1 - ramp(f, 9, 22, 0, 0.8);
    fluid.scale.set(left < 0.6 ? 0.8 : 1, left, left < 0.6 ? 0.8 : 1);
    fluid.position.y = 0.1 + 0.5 * left;
    const grow = ramp(f, 11, 40, 0.001, 1, Easing.out(Easing.cubic));
    pool.scale.set(1.55 * grow, 1, 1.45 * grow);
    pool.position.x = 0.85 + 0.35 * grow;
    drops.forEach((d, i) => {
      const t = Math.max(0, f - 12) / fps, a = -1.1 + (i / 15) * 2.2, s = 1.8 + ((i * 7) % 5) * 0.45;
      d.visible = f >= 12;
      d.position.set(1.2 + Math.cos(a) * s * Math.min(t, 0.5), Math.max(0.02, 0.3 + (2 + ((i * 3) % 4) * 0.5) * t - 7 * t * t), Math.sin(a) * s * Math.min(t, 0.5) + 0.2);
    });
    sm.drift(f, 0.2 * ramp(f, 12, 24));
    look(camera, v(0.35, 3.3, 9.6 - f * 0.02), v(0.42, 0.95, 0));
  };
};

const doctor: Visual = ({ scene, camera }) => {
  const g = new THREE.Group().add(masalaDabba(), stethoscope());
  g.scale.setScalar(0.84);
  g.position.x = 0.12;
  scene.add(g);
  return (f) => {
    g.rotation.y = -0.16 + f * 0.0045;
    look(camera, v(0, 5.2, 9.7 - f * 0.018), v(0, 0.95, 0));
  };
};

const remedies: Visual = ({ scene, camera }) => {
  const t = toothpasteTube();
  t.scale.setScalar(0.56);
  t.rotation.set(0.2, 0.22, 0.1);
  const tubeG = new THREE.Group().add(t);
  t.position.set(0.8, 0.29, 0);
  const haldi = new THREE.Group().add(katori(), mound("#e0950c", "haldi", 0.46, 0.34));
  haldi.children[1]!.position.y = 0.32;
  haldi.scale.setScalar(1.25);
  const oil = oilBottle(), ice = iceCubes();
  oil.scale.setScalar(0.86);
  ice.scale.setScalar(0.84);
  const items: [THREE.Object3D, number, number, number][] = [
    [tubeG, -0.92, -1.35, 8],
    [haldi, 0.92, -1.35, 30],
    [oil, -0.92, 1.35, 50],
    [ice, 0.92, 1.35, 68],
  ];
  for (const [o, x, z] of items) {
    o.position.set(x, 0, z);
    scene.add(o);
  }
  return (f) => {
    for (const [o, , , at] of items) {
      o.visible = f >= at - 4;
      o.position.y = interpolate(f, [at - 4, at + 3, at + 6, at + 9], [2.6, 0, 0.1, 0], clamp);
    }
    look(camera, v(0, 7.4, 9.0 - f * 0.005), v(0, 0.35, 0.05));
  };
};

export const visuals = { tube, tubeStop, blob, tawa: tawaScene, chai, doctor, remedies } satisfies Record<string, Visual>;
export type VisualName = keyof typeof visuals;
