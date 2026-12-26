import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { shadowed, steel } from "./props";
import { blotch, canvasTexture, puff, rng } from "./textures";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Red leather. The polished half carries the stamp; the other half is scuffed. */
const leather = (rough: boolean) =>
  canvasTexture(2048, 512, (c) => {
    const r = rng(rough ? "rough" : "shine");
    c.fillStyle = rough ? "#7d1f18" : "#a30f12";
    c.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 260; i++) blotch(c, r() * 2048, r() * 512, 20 + r() * 70, rough ? "60,18,12" : "190,30,24", 0.16);
    if (rough) {
      for (let i = 0; i < 1500; i++) {
        const x = r() * 2048, y = r() * 512, a = r() * 6.28, l = 6 + r() * 34;
        c.strokeStyle = r() > 0.35 ? `rgba(214,160,130,${0.15 + r() * 0.35})` : "rgba(40,10,8,.5)";
        c.lineWidth = 1 + r() * 2.5;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        c.stroke();
      }
      for (let i = 0; i < 120; i++) blotch(c, r() * 2048, r() * 512, 8 + r() * 26, "205,150,120", 0.5);
    } else {
      c.fillStyle = "#e3b64c";
      c.textAlign = "center";
      c.font = '800 84px "Barlow Condensed"';
      for (let i = 0; i < 3; i++) c.fillText("BUT WHY SONU?", (i + 0.5) * (2048 / 3), 330);
    }
  });

/** Unit-radius ball. The seam lies in the xz plane; polished half up, scuffed half down. */
export function cricketBall() {
  const g = new THREE.Group();
  const worn = leather(true);
  const half = (start: number, m: THREE.Material) => new THREE.Mesh(new THREE.SphereGeometry(1, 128, 48, 0, Math.PI * 2, start, Math.PI / 2), m);
  g.add(
    half(0, new THREE.MeshPhysicalMaterial({ map: leather(false), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 })),
    half(Math.PI / 2, new THREE.MeshStandardMaterial({ map: worn, bumpMap: worn, bumpScale: 5, roughness: 0.95 })),
  );
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.995, 0.035, 14, 160), new THREE.MeshStandardMaterial({ color: "#6d1510", roughness: 0.6 }));
  ridge.rotation.x = Math.PI / 2;
  ridge.scale.z = 2.4;
  g.add(ridge);
  const rows = [-0.115, -0.07, -0.026, 0.026, 0.07, 0.115], n = 84;
  const thread = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0125, 0.034, 4, 8), new THREE.MeshStandardMaterial({ color: "#f3ead6", roughness: 0.7 }), rows.length * n);
  const o = new THREE.Object3D();
  rows.forEach((y, j) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2, r = Math.sqrt(1 - y * y) + (Math.abs(y) < 0.08 ? 0.03 : 0.008);
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      o.rotation.set(0, -a, 0);
      o.rotateX(Math.PI / 2 + (j < 3 ? 0.35 : -0.35));
      o.updateMatrix();
      thread.setMatrixAt(j * n + i, o.matrix);
    }
  });
  g.add(thread);
  return shadowed(g);
}

export function stumps() {
  const g = new THREE.Group();
  const wood = new THREE.MeshPhysicalMaterial({ color: "#e0b26a", roughness: 0.4, clearcoat: 0.4 });
  const sticks = [-0.075, 0, 0.075].map((x) => {
    const pivot = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.52, 20), wood);
    s.position.y = 0.26;
    pivot.add(s);
    pivot.position.x = x;
    g.add(pivot);
    return pivot;
  });
  const bails = [-0.038, 0.038].map((x) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 10), wood);
    b.rotation.z = Math.PI / 2;
    b.position.set(x, 0.532, 0);
    g.add(b);
    return b;
  });
  shadowed(g);
  return {
    group: g,
    /** Seconds since the ball hit; negative means still standing. */
    broken: (t: number) => {
      const k = Math.min(1, Math.max(0, t) * 3.2);
      sticks[0]!.rotation.set(-0.25 * k, 0, 0.3 * k);
      sticks[1]!.rotation.set(-1.15 * k, 0, 0.1 * k);
      sticks[2]!.rotation.set(-0.5 * k, 0, -0.55 * k);
      bails.forEach((b, i) => {
        const s = Math.max(0, t), dir = i ? 1 : -1;
        b.position.set(0.038 * dir + dir * 0.55 * s, Math.max(0.02, 0.532 + 1.9 * s - 3.4 * s * s), -0.5 * s);
        b.rotation.set(s * 11, s * 7, Math.PI / 2 + s * 9 * dir);
      });
    },
  };
}

/** Cut-out round ground: turf over soil, a pitch, boundary rope, a stand and floodlights. */
export function stadium() {
  const g = new THREE.Group(), R = 2.2;
  const turf = canvasTexture(1024, 1024, (c) => {
    const r = rng("turf");
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#3f8a37" : "#57a548";
      c.fillRect(0, i * 64, 1024, 64);
    }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = r() > 0.5 ? "rgba(20,60,15,.25)" : "rgba(170,215,120,.2)";
      c.fillRect(r() * 1024, r() * 1024, 1.5, 4);
    }
  });
  const soil = canvasTexture(1024, 128, (c) => {
    const r = rng("soil");
    c.fillStyle = "#6a432a";
    c.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 900; i++) blotch(c, r() * 1024, r() * 128, 3 + r() * 14, r() > 0.6 ? "165,125,90" : "45,25,14", 0.45);
    c.fillStyle = "#4b8f3d";
    c.fillRect(0, 0, 1024, 16);
  }, [3, 1]);
  const side = new THREE.MeshStandardMaterial({ map: soil, bumpMap: soil, bumpScale: 3, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.4, 160), [side, new THREE.MeshStandardMaterial({ map: turf, roughness: 0.95 }), side]);
  ground.position.y = 0.42;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R + 0.24, 0.22, 160), new THREE.MeshPhysicalMaterial({ color: "#3b2216", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  base.position.y = 0.11;
  g.add(shadowed(ground), shadowed(base));

  const field = new THREE.Group();
  field.position.y = 0.62;
  g.add(field);
  const clay = canvasTexture(256, 1024, (c) => {
    const r = rng("pitch");
    c.fillStyle = "#cfae78";
    c.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 320; i++) blotch(c, r() * 256, r() * 1024, 8 + r() * 34, r() > 0.5 ? "150,112,66" : "232,206,160", 0.25);
    c.fillStyle = "#fffaf0";
    for (const y of [112, 906]) c.fillRect(0, y, 256, 8);
    for (const y of [48, 970]) c.fillRect(52, y, 152, 8);
  });
  const pitch = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.02, 3.3, 3, 0.008), new THREE.MeshStandardMaterial({ color: "#c9a670", roughness: 1 }));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.28), new THREE.MeshStandardMaterial({ map: clay, roughness: 1 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.0125;
  top.receiveShadow = true;
  const rope = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.026, 10, 200), new THREE.MeshStandardMaterial({ color: "#f7f2e6", roughness: 0.7 }));
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 0.02;
  field.add(shadowed(pitch), top, shadowed(rope));

  // Tiered stand round the back, full of people.
  const r = rng("crowd"), a0 = Math.PI * 1.1, a1 = Math.PI * 1.9, tiers = 5;
  const concrete = new THREE.MeshStandardMaterial({ color: "#c7cbd0", roughness: 0.85 });
  for (let i = 0; i < tiers; i++) {
    const s = new THREE.Shape();
    s.absarc(0, 0, R + 0.06 + (i + 1) * 0.12, a0, a1, false);
    s.absarc(0, 0, R - 0.06 + i * 0.12, a1, a0, true);
    const step = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16 + i * 0.13, bevelEnabled: false, curveSegments: 90 }), concrete);
    step.rotation.x = Math.PI / 2;
    step.position.y = 0.16 + i * 0.13;
    step.scale.y = -1; // keep the arc at the back after laying it flat
    step.rotation.x = -Math.PI / 2;
    step.position.y = 0;
    field.add(shadowed(step));
  }
  const spots: THREE.Vector3[] = [];
  for (let i = 0; i < tiers; i++) for (let a = a0 + 0.03; a < a1 - 0.02; a += 0.034) if (r() > 0.08) {
    const q = R + 0.02 + i * 0.12;
    spots.push(V(Math.cos(a) * q, 0.16 + i * 0.13 + 0.045, Math.sin(a) * q));
  }
  const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.024, 0.045, 4, 10), new THREE.MeshStandardMaterial({ roughness: 0.8 }), spots.length);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), spots.length);
  const shirts = ["#1f6fd1", "#1f6fd1", "#2a86e8", "#ff8a1f", "#f4f4f4", "#ffd23f", "#d9372c"], skins = ["#8a5634", "#a56b43", "#6f4327"];
  spots.forEach((_, i) => {
    crowd.setColorAt(i, new THREE.Color(shirts[Math.floor(r() * shirts.length)]!));
    heads.setColorAt(i, new THREE.Color(skins[Math.floor(r() * 3)]!));
  });
  crowd.castShadow = true;
  field.add(crowd, heads);

  const metal = steel("#c9ccd0"), lamp = new THREE.MeshBasicMaterial({ color: "#fffbe8" });
  for (const a of [Math.PI * 1.08, Math.PI * 1.92]) {
    const t = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.9, 16), metal);
    pole.position.y = 0.95;
    const head = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.34, 0.06, 3, 0.02), metal);
    head.position.y = 2.0;
    t.add(pole, head);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), lamp);
      l.position.set(-0.195 + i * 0.13, 1.93 + j * 0.14, 0.034);
      t.add(l);
    }
    t.position.set(Math.cos(a) * (R + 0.02), 0, Math.sin(a) * (R + 0.02));
    t.rotation.y = a > Math.PI * 1.5 ? -0.5 : 0.5;
    field.add(shadowed(t));
  }

  const o = new THREE.Object3D();
  return {
    group: g,
    field,
    /** Crowd jumps harder as `joy` goes up. */
    cheer: (frame: number, joy: number) => {
      spots.forEach((p, i) => {
        const up = Math.max(0, Math.sin(frame * 0.45 + i * 1.7)) * 0.055 * joy;
        o.position.set(p.x, p.y + up, p.z);
        o.updateMatrix();
        crowd.setMatrixAt(i, o.matrix);
        o.position.y += 0.062;
        o.updateMatrix();
        heads.setMatrixAt(i, o.matrix);
      });
      crowd.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Comet trail through a list of points, revealed up to `p`. */
export function trail(points: THREE.Vector3[], color: string, radius: number, opacity = 0.85) {
  const seg = 160, rad = 10, curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, seg, radius, rad);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  return { mesh, curve, show: (p: number) => geo.setDrawRange(0, Math.floor(p * seg) * rad * 6) };
}

/** Bowler's white trousers and shoes, with the red mark on the thigh. About 3.3 tall, front faces +z. */
export function trousers() {
  const g = new THREE.Group();
  const cloth = canvasTexture(1024, 1024, (c) => {
    c.fillStyle = "#efece2";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1024; i += 4) {
      c.fillStyle = "rgba(120,115,100,.10)";
      c.fillRect(i, 0, 1.5, 1024);
      c.fillRect(0, i, 1024, 1.5);
    }
  });
  const mat = new THREE.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 1.5, roughness: 0.95, side: THREE.DoubleSide });
  const stained = mat.clone();
  stained.vertexColors = true;
  const top = 2.95, crotch = 2.1, hem = 0.42;
  for (const side of [-1, 1]) {
    // Each leg runs from hem to waist; above the crotch the two halves merge into the hips.
    const geo = new THREE.CylinderGeometry(1, 1, 1, 120, 160, true), p = geo.attributes.position as THREE.BufferAttribute, col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), t = p.getY(i) + 0.5, y = hem + t * (top - hem);
      const up = Math.min(1, Math.max(0, (y - 1.7) / (top - 1.7)));
      const rx = 0.3 + 0.13 * t - 0.05 * up, rz = 0.31 + 0.13 * t;
      const cx = side * (0.42 - 0.1 * t - 0.03 * up);
      const loose = 1 - 0.75 * up;
      const fold = 1 + loose * (0.035 * Math.sin(y * 7 + a * 2 + side) + 0.02 * Math.sin(y * 17 + a * 3)) + (y < 0.75 ? 0.06 * Math.sin(y * 34 + a * 2) : 0);
      const crease = y < crotch ? 0.025 * Math.exp(-((a - Math.PI / 2) ** 2) * 60) : 0;
      const x = cx + Math.cos(a) * rx * fold, z = Math.sin(a) * rz * fold + crease;
      p.setXYZ(i, x, y, z);
      const d = z > 0 && side > 0 ? Math.exp(-(((x - 0.42) / 0.13) ** 2) - ((y - 1.78) / 0.36) ** 2) : 0;
      col.push(1 - 0.3 * d, 1 - 0.88 * d, 1 - 0.9 * d);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, stained));
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 10, 24), new THREE.MeshPhysicalMaterial({ color: "#f8f8f6", roughness: 0.4, clearcoat: 0.3 }));
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.05, 1, 0.85);
    shoe.position.set(side * 0.44, 0.42, 0.2);
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.09, 0.7, 4, 0.04), new THREE.MeshStandardMaterial({ color: "#d5342a", roughness: 0.7 }));
    sole.position.set(side * 0.44, 0.285, 0.2);
    g.add(shoe, sole);
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.17, 90, 1, true), new THREE.MeshStandardMaterial({ color: "#1f4f9c", roughness: 0.8, side: THREE.DoubleSide }));
  band.scale.set(0.735, 1, 0.49);
  band.position.y = top;
  const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 90), new THREE.MeshStandardMaterial({ color: "#163a73", roughness: 0.9 }));
  cap.rotation.x = -Math.PI / 2;
  cap.scale.set(0.725, 0.48, 1);
  cap.position.y = top + 0.03;
  g.add(band, cap);
  return shadowed(g);
}

/**
 * Side view of air passing a ball of radius 1, moving left to right.
 * The seam leans down at the front, so it trips the lower layer: that air clings longer and leaves the
 * ball further round, the wake tips up, and the ball is pushed down, towards the seam side.
 */
export function airflow() {
  const g = new THREE.Group(), X0 = -2.35, X1 = 2.75;
  const around = (psi: number, x: number) => {
    // Height of the streamline of ideal flow round a circle (bisection on the stream function).
    let lo = 0, hi = 6;
    for (let i = 0; i < 40; i++) {
      const y = (lo + hi) / 2, r2 = x * x + y * y;
      if (r2 < 1 || y * (1 - 1 / r2) < psi) lo = y; else hi = y;
    }
    return lo;
  };
  const line = (psi: number, upper: boolean) => {
    const leave = upper ? 0.02 : 0.62, pts: THREE.Vector3[] = [];
    const y0 = around(psi, leave), slope = (around(psi, leave) - around(psi, leave - 0.03)) / 0.03;
    for (let i = 0; i <= 130; i++) {
      const x = X0 + ((X1 - X0) * i) / 130, free = around(psi, x) * (upper ? 1 : -1);
      if (x <= leave) { pts.push(V(x, free, 0)); continue; }
      const d = x - leave;
      const wake = upper ? y0 + 0.16 * d : -(y0 + slope * 0.75 * (1 - Math.exp(-d * 1.3)) / 1.3) + 0.1 * d;
      pts.push(V(x, wake, 0));
    }
    return pts;
  };
  const dash = canvasTexture(256, 8, (c) => {
    const s = c.createLinearGradient(0, 0, 256, 0);
    s.addColorStop(0, "rgba(255,255,255,.18)");
    s.addColorStop(0.6, "rgba(255,255,255,.45)");
    s.addColorStop(0.93, "#fff");
    s.addColorStop(1, "rgba(255,255,255,.18)");
    c.clearRect(0, 0, 256, 8);
    c.fillStyle = s;
    c.fillRect(0, 0, 256, 8);
  }, [5, 1]);
  const mats = { up: [] as THREE.MeshBasicMaterial[], down: [] as THREE.MeshBasicMaterial[] };
  for (const upper of [true, false]) {
    [0.035, 0.16, 0.36, 0.62, 0.95].forEach((psi, i) => {
      const m = new THREE.MeshBasicMaterial({ color: upper ? "#7fd4ff" : "#ffb23f", map: dash, transparent: true, depthWrite: false });
      m.userData.fade = 1 - i * 0.14;
      mats[upper ? "up" : "down"].push(m);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line(psi, upper)), 220, 0.032 - i * 0.003, 10), m));
    });
  }
  // Churned air behind the ball.
  const r = rng("wake"), map = puff();
  const eddies = Array.from({ length: 34 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: "#dfe9f2", transparent: true, depthWrite: false }));
    g.add(s);
    return { s, off: r(), y: r() - 0.5, k: r() * 6.28 };
  });
  return {
    group: g,
    flow: (frame: number, up: number, down: number) => {
      dash.offset.x = -frame * 0.045;
      for (const m of mats.up) m.opacity = m.userData.fade * up;
      for (const m of mats.down) m.opacity = m.userData.fade * down;
      for (const { s, off, y, k } of eddies) {
        const t = (frame / 40 + off) % 1;
        s.position.set(0.85 + t * 1.8, 0.22 + t * 0.42 + y * (0.95 - 0.1 * t) + 0.09 * Math.sin(frame * 0.35 + k), 0.05);
        s.scale.setScalar(0.24 + 0.3 * t);
        s.material.rotation = frame * 0.2 + k;
        s.material.opacity = 0.3 * Math.sin(t * Math.PI) * Math.max(up, down);
      }
    },
  };
}

/** Open wind tunnel: base, gridded back board and a fan. */
export function windTunnel() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.24, 2.1, 6, 0.06), new THREE.MeshPhysicalMaterial({ color: "#3b2216", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  base.position.y = 0.12;
  const grid = canvasTexture(1024, 768, (c) => {
    c.fillStyle = "#12324a";
    c.fillRect(0, 0, 1024, 768);
    c.strokeStyle = "rgba(150,205,235,.2)";
    c.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 768); c.stroke(); }
    for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(1024, i * 64); c.stroke(); }
  });
  const edge = new THREE.MeshStandardMaterial({ color: "#d8c3a0", roughness: 0.8 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 0.12), [edge, edge, edge, edge, new THREE.MeshStandardMaterial({ map: grid, roughness: 0.7 }), edge]);
  board.position.set(0, 1.59, -0.85);
  const metal = steel("#cfd2d5"), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 20), metal);
  rod.position.set(0, 0.6, 0);
  const fan = new THREE.Group(), blades = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.075, 18, 90), new THREE.MeshPhysicalMaterial({ color: "#e0a11b", roughness: 0.35, clearcoat: 0.6 }));
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 20), metal);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.78, 0.03, 3, 0.012), metal), arm = new THREE.Group();
    b.position.y = 0.5;
    b.rotation.y = 0.55;
    arm.add(b);
    arm.rotation.z = (i / 5) * Math.PI * 2;
    blades.add(arm);
  }
  fan.add(ring, hub, blades);
  fan.rotation.y = Math.PI / 2;
  fan.position.set(-1.55, 1.55, 0);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.6, 0.5, 3, 0.04), metal);
  foot.position.set(-1.55, 0.4, 0);
  g.add(shadowed(base), shadowed(board), shadowed(rod), shadowed(fan), shadowed(foot));
  return { group: g, spin: (frame: number) => { blades.rotation.z = -frame * 0.55; } };
}

/** Flat 3D arrow pointing down, for the push on the ball. */
export function pushArrow() {
  const s = new THREE.Shape();
  ([[-0.13, 0], [0.13, 0], [0.13, -0.62], [0.32, -0.62], [0, -1.05], [-0.32, -0.62], [-0.13, -0.62]] as const).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: "#ff3b22", emissive: "#a01505", emissiveIntensity: 0.6, roughness: 0.4 })));
}

export const plinth = (w: number, d: number) => {
  const b = new THREE.Mesh(new RoundedBoxGeometry(w, 0.24, d, 6, 0.06), new THREE.MeshPhysicalMaterial({ color: "#3b2216", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  b.position.y = 0.12;
  return shadowed(b);
};
