import * as THREE from "three";
import { Easing, interpolate } from "remotion";
import { airflow, cricketBall, plinth, pushArrow, stadium, stumps, trail, trousers, windTunnel } from "./cricket";
import type { Visual } from "./visuals";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (f: number, a: number, b: number, from = 0, to = 1, easing = Easing.inOut(Easing.cubic)) => interpolate(f, [a, b], [from, to], { ...clamp, easing });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const look = (c: THREE.PerspectiveCamera, p: THREE.Vector3, t: THREE.Vector3) => {
  c.position.copy(p);
  c.lookAt(t);
};

/** One delivery: where a straight ball would go, and where the swinging one goes. */
const delivery = () => {
  const straight: THREE.Vector3[] = [], swung: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const s = i / 40, z = 1.5 - s * 2.88, pitch = 0.8;
    const y = s < pitch ? 0.72 - 0.64 * (s / pitch) ** 1.8 : 0.08 + 0.24 * Math.sin(((s - pitch) / (1 - pitch)) * 1.3);
    // Swing builds up in the air; after pitching the ball just carries on in its new direction.
    const bend = 0.6 * (s < pitch ? s * s : pitch * pitch + 2 * pitch * (s - pitch));
    straight.push(V(0.24 - s * 0.8, y, z));
    swung.push(V(0.24 - s * 0.8 + bend, y, z)); // ends on middle stump
  }
  return { straight, swung };
};

const match = (swingAt: number, flight: number, explain: boolean): Visual => ({ scene, camera }) => {
  const s = stadium(), near = stumps(), far = stumps(), ball = cricketBall(), d = delivery();
  const real = trail(d.swung, "#ff5a36", 0.03), ghost = trail(d.straight, explain ? "#1fb6ff" : "#ffffff", explain ? 0.032 : 0.02, explain ? 0.95 : 0.6);
  near.group.position.set(0.02, 0.01, 1.58);
  far.group.position.set(0, 0.01, -1.42);
  ball.scale.setScalar(0.095);
  s.field.add(near.group, far.group, ball, real.mesh, ghost.mesh);
  s.group.scale.setScalar(0.62);
  scene.add(s.group);
  near.broken(-1);
  return (f) => {
    const p = ramp(f, swingAt, swingAt + flight, 0, 1, Easing.linear), hit = (f - swingAt - flight) / 30;
    ball.position.copy(real.curve.getPoint(p));
    if (hit > 0) ball.position.add(V(0.35 * hit, -0.05 * hit, -0.45 * hit));
    ball.position.y = Math.max(0.09, ball.position.y);
    ball.rotation.set(-f * 0.75, 0, Math.PI / 2 - 0.35);
    real.show(p);
    ghost.show(explain ? ramp(f, 6, 40) : p);
    far.broken(hit);
    s.cheer(f, 0.25 + 0.75 * ramp(f, swingAt + flight, swingAt + flight + 8));
    s.group.rotation.y = 0.2 - f * 0.0008;
    look(camera, V(0.15, 5.6 - f * 0.004, 9.6 - f * 0.009), V(0, 0.75, 0));
  };
};

const ballSides: Visual = ({ scene, camera }) => {
  const ball = cricketBall(), g = new THREE.Group(), stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.2, 64), new THREE.MeshStandardMaterial({ color: "#b8893c", metalness: 0.9, roughness: 0.35 }));
  stand.castShadow = stand.receiveShadow = true;
  stand.position.y = 0.34;
  ball.position.y = 1.38;
  g.add(plinth(2.5, 1.9), stand, ball);
  g.scale.setScalar(0.86);
  scene.add(g);
  return (f) => {
    // Seam first, then tip the polished half to camera, then the scuffed half.
    const tip = ramp(f, 34, 52, 0, 1) - ramp(f, 74, 96, 0, 2);
    ball.rotation.set(tip * 1.0, 0, 0);
    ball.rotateY(-0.35 + f * 0.012);
    look(camera, V(0.5 - f * 0.006, 2.7, 7.9 - f * 0.005), V(0, 1.08, 0));
  };
};

const rub: Visual = ({ scene, camera }) => {
  const g = new THREE.Group(), legs = trousers(), ball = cricketBall();
  ball.scale.setScalar(0.23);
  g.add(plinth(2.3, 1.7), legs, ball);
  g.scale.setScalar(0.69);
  g.rotation.y = -0.25;
  scene.add(g);
  return (f) => {
    const s = Math.sin(f * 0.52);
    ball.position.set(0.44 + 0.02 * s, 1.8 + 0.26 * s, 0.63);
    ball.rotation.set(-1.0 + 0.3 * s, 0.4, 0.5);
    legs.rotation.z = 0.006 * s;
    look(camera, V(1.0 - f * 0.006, 2.9, 7.7 - f * 0.012), V(0.05, 1.1, 0));
  };
};

const air: Visual = ({ scene, camera }) => {
  const g = new THREE.Group(), t = windTunnel(), a = airflow(), ball = cricketBall(), arrow = pushArrow(), model = new THREE.Group();
  ball.rotation.z = 0.36; // seam leans down at the front
  a.group.position.z = 0.02;
  model.add(ball, a.group);
  model.scale.setScalar(0.6);
  model.position.set(0, 1.55, 0.1);
  arrow.scale.setScalar(0.85);
  g.add(t.group, model, arrow);
  g.scale.setScalar(0.71);
  scene.add(g);
  return (f) => {
    const push = ramp(f, 166, 192);
    t.spin(f);
    a.flow(f, ramp(f, 2, 16) * (1 - 0.72 * ramp(f, 80, 92) + 0.72 * ramp(f, 158, 170)), ramp(f, 80, 96));
    ball.position.y = -0.34 * push + 0.02 * Math.sin(f * 0.6);
    arrow.visible = f > 164;
    arrow.position.set(0, 0.92 - 0.14 * push + 0.03 * Math.sin(f * 0.3), 0.75);
    arrow.scale.setScalar(0.6 * ramp(f, 164, 174, 0.01, 1, Easing.out(Easing.back(1.8))));
    const x = 0.35 - f * 0.0022;
    look(camera, V(x, 2.6, 8.9 - f * 0.005), V(0, 1.08, 0));
  };
};

export const cricketVisuals = {
  swingIn: match(14, 52, false),
  ballSides,
  rub,
  air,
  swingOut: match(56, 48, true),
} satisfies Record<string, Visual>;
