import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { katori, masalaDabba, oilBottle, shadowed, steel } from "./props";
import { blotch, canvasTexture, counterTop, rng } from "./textures";

const W = 3.9, D = 2.8, H = 2.5, T = 0.16;

/** Glazed kitchen tiles, with a printed flower on some of them. */
const tiles = (accent: string, cols: number, rows: number, seed: string) =>
  canvasTexture(cols * 128, rows * 128, (c) => {
    const r = rng(seed);
    c.fillStyle = "#8d8272";
    c.fillRect(0, 0, cols * 128, rows * 128);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = i * 128 + 3, y = j * 128 + 3, band = j === Math.floor(rows / 2);
        c.fillStyle = band ? accent : `hsl(40 ${28 + r() * 8}% ${80 + r() * 6}%)`;
        c.beginPath();
        c.roundRect(x, y, 122, 122, 7);
        c.fill();
        if (band || (i + j * 2) % 5 === 0) {
          c.fillStyle = band ? "#f4e8cf" : accent;
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            c.beginPath();
            c.ellipse(x + 61 + Math.cos(a) * 21, y + 61 + Math.sin(a) * 21, 17, 8, a, 0, 7);
            c.fill();
          }
        }
        if (r() > 0.7) blotch(c, x + r() * 120, y + r() * 120, 30, "110,80,40", 0.1);
      }
  });

/** Small Indian kitchen, cut open like a doll's house. Props go into `floor`. */
export function kitchen(accent: string) {
  const g = new THREE.Group(), floor = new THREE.Group();
  const plaster = new THREE.MeshStandardMaterial({ color: "#d8c3a0", roughness: 0.9 });
  const glaze = (cols: number, rows: number, seed: string) => new THREE.MeshPhysicalMaterial({ map: tiles(accent, cols, rows, seed), roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(W + 0.5, 0.24, D + 0.5, 6, 0.06), new THREE.MeshPhysicalMaterial({ color: "#3b2216", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  base.position.y = 0.12;
  // Counter slab with its brick support showing in the cut.
  const brick = canvasTexture(1024, 128, (c) => {
    const r = rng("brick");
    c.fillStyle = "#c9b899";
    c.fillRect(0, 0, 1024, 128);
    for (let j = 0; j < 3; j++)
      for (let i = -1; i < 13; i++) {
        c.fillStyle = `hsl(${12 + r() * 8} ${48 + r() * 12}% ${36 + r() * 12}%)`;
        c.fillRect(i * 82 + (j % 2) * 41 + 3, j * 43 + 3, 76, 37);
      }
  });
  const support = new THREE.Mesh(new THREE.BoxGeometry(W, 0.34, D), new THREE.MeshStandardMaterial({ map: brick, bumpMap: brick, bumpScale: 2, roughness: 0.95 }));
  support.position.y = 0.41;
  const stone = counterTop();
  const slab = new THREE.Mesh(new RoundedBoxGeometry(W + 0.08, 0.12, D + 0.08, 4, 0.025), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.32, color: "#cfc6bd" }));
  slab.position.y = 0.64;
  floor.position.y = 0.7;

  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), [plaster, plaster, plaster, plaster, glaze(11, 7, "back"), plaster]);
  back.position.set(0, 0.7 + H / 2, -D / 2 + T / 2);
  const side = new THREE.Mesh(new THREE.BoxGeometry(T, H, D - T), [plaster, glaze(7, 7, "side"), plaster, plaster, plaster, plaster]);
  side.position.set(W / 2 - T / 2, 0.7 + H / 2, T / 2);

  // Barred window.
  const win = new THREE.Group();
  const sky = canvasTexture(64, 128, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 128);
    s.addColorStop(0, "#8ec5ea");
    s.addColorStop(1, "#fff0cf");
    c.fillStyle = s;
    c.fillRect(0, 0, 64, 128);
  });
  const wood = new THREE.MeshStandardMaterial({ color: "#28594f", roughness: 0.55 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.95), new THREE.MeshBasicMaterial({ map: sky }));
  win.add(pane);
  for (const [w, h, x, y] of [[1.04, 0.09, 0, 0.5], [1.04, 0.09, 0, -0.5], [0.09, 1.09, -0.48, 0], [0.09, 1.09, 0.48, 0]] as const) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), wood);
    bar.position.set(x, y, 0.03);
    win.add(shadowed(bar));
  }
  for (let i = -2; i <= 2; i++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.95, 10), wood);
    rod.position.set(i * 0.16, 0, 0.03);
    win.add(rod);
  }
  win.position.set(-1.05, 0.7 + 1.72, -D / 2 + T + 0.01);

  // Shelf with steel on it.
  const shelf = new THREE.Group();
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 1.7), new THREE.MeshStandardMaterial({ color: "#6e4526", roughness: 0.6 }));
  const metal = steel();
  shelf.add(shadowed(plank));
  [-0.6, -0.25].forEach((z, i) => {
    for (let k = 0; k < 3 - i; k++) {
      const b = katori(metal);
      b.scale.setScalar(0.28);
      b.position.set(0, 0.03 + k * 0.05, z);
      shelf.add(b);
    }
  });
  const oil = oilBottle(), tin = masalaDabba();
  oil.scale.setScalar(0.3);
  oil.position.set(0, 0.03, 0.12);
  tin.scale.setScalar(0.1);
  tin.position.set(0, 0.03, 0.5);
  shelf.add(oil, tin);
  shelf.position.set(W / 2 - T - 0.17, 0.7 + 1.62, 0.1);

  g.add(shadowed(base), shadowed(support), shadowed(slab), shadowed(back), shadowed(side), win, shelf, floor);
  g.rotation.y = 0.42;
  g.scale.setScalar(0.585);
  return { group: g, floor };
}
