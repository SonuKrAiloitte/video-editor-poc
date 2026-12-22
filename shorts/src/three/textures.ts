import * as THREE from "three";
import { random } from "remotion";

/** Seeded, so every render worker draws exactly the same texture. */
export const rng = (seed: string) => {
  let i = 0;
  return () => random(`${seed}${i++}`);
};

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

export function blotch(c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Lime-washed wall: patchy colour, brush streaks, a few chips. */
export const wallTexture = (color: string) =>
  canvasTexture(1536, 1152, (c) => {
    const r = rng("wall");
    c.fillStyle = color;
    c.fillRect(0, 0, 1536, 1152);
    for (let i = 0; i < 260; i++) blotch(c, r() * 1536, r() * 1152, 40 + r() * 150, r() > 0.5 ? "255,235,205" : "0,0,0", 0.02 + r() * 0.05);
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = r() > 0.5 ? "rgba(255,240,220,.03)" : "rgba(0,0,0,.035)";
      c.fillRect(r() * 1536, r() * 1152, 1 + r() * 3, 20 + r() * 110);
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(235,220,195,${0.08 + r() * 0.2})`;
      c.beginPath();
      c.ellipse(r() * 1536, r() * 1152, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7);
      c.fill();
    }
  });

/** Speckled dark granite, the usual Indian kitchen slab. */
export const counterTop = () =>
  canvasTexture(2048, 1200, (c) => {
    const r = rng("stone");
    c.fillStyle = "#3a3431";
    c.fillRect(0, 0, 2048, 1200);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = ["rgba(190,170,150,.4)", "rgba(15,12,10,.6)", "rgba(125,90,72,.5)", "rgba(235,225,210,.28)"][Math.floor(r() * 4)]!;
      c.beginPath();
      c.ellipse(r() * 2048, r() * 1200, 0.8 + r() * 3.4, 0.8 + r() * 2.4, r() * 3, 0, 7);
      c.fill();
    }
  });

export const rotiTexture = () =>
  canvasTexture(1024, 1024, (c) => {
    const r = rng("roti");
    c.fillStyle = "#e2bd84";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 420; i++) blotch(c, r() * 1024, r() * 1024, 14 + r() * 60, r() > 0.45 ? "246,222,176" : "190,136,76", 0.12 + r() * 0.2);
    for (let i = 0; i < 85; i++) {
      const x = r() * 1024, y = r() * 1024, s = 8 + r() * 30;
      blotch(c, x, y, s * 1.9, "140,78,32", 0.5);
      blotch(c, x + r() * 6, y, s, "52,24,10", 0.4 + r() * 0.5);
    }
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = r() > 0.5 ? "rgba(120,72,30,.22)" : "rgba(255,240,205,.25)";
      c.fillRect(r() * 1024, r() * 1024, 2, 2);
    }
  });

/** Seasoned iron: black with rust-brown rings worn into it. */
export const ironTexture = () =>
  canvasTexture(1024, 1024, (c) => {
    const r = rng("iron");
    c.fillStyle = "#1d1a19";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 170; i++) {
      c.strokeStyle = r() > 0.6 ? `rgba(110,76,54,${r() * 0.2})` : `rgba(150,145,140,${r() * 0.11})`;
      c.lineWidth = 1 + r() * 3;
      const a = r() * 6.28;
      c.beginPath();
      c.arc(512, 512, 20 + r() * 490, a, a + 0.5 + r() * 2.5);
      c.stroke();
    }
    for (let i = 0; i < 150; i++) blotch(c, r() * 1024, r() * 1024, 10 + r() * 50, r() > 0.5 ? "95,60,40" : "0,0,0", 0.22);
  });

/** Fine circular scratches, used as a roughness map on steel. */
export const steelRoughness = () => {
  const t = canvasTexture(512, 512, (c) => {
    const r = rng("steel");
    c.fillStyle = "#6a6a6a";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      const v = 60 + r() * 140;
      c.fillStyle = `rgba(${v},${v},${v},.22)`;
      c.fillRect(0, r() * 512, 512, 0.6 + r() * 1.6);
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

export const powder = (color: string, seed: string) =>
  canvasTexture(256, 256, (c) => {
    const r = rng(seed);
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = r() > 0.5 ? "rgba(255,255,220,.16)" : "rgba(40,15,0,.2)";
      c.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
  });

export const puff = () =>
  canvasTexture(128, 128, (c) => {
    blotch(c, 64, 64, 64, "255,255,255", 0.55);
  });

/** Invented brand, so no real company is shown next to a "do not do this". */
export const tubeLabel = () =>
  canvasTexture(2048, 1024, (c) => {
    c.fillStyle = "#f6f4ee";
    c.fillRect(0, 0, 2048, 1024);
    c.fillStyle = "#c9231c";
    c.fillRect(0, 0, 2048, 250);
    c.fillRect(0, 800, 2048, 224);
    c.fillStyle = "#1c7a5c";
    c.fillRect(0, 262, 2048, 24);
    c.fillRect(0, 764, 2048, 24);
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const x of [512, 1536]) {
      c.fillStyle = "#c9231c";
      c.font = '800 250px "Baloo 2"';
      c.fillText("चमकदाँत", x, 500);
      c.fillStyle = "#1c7a5c";
      c.font = '800 74px "Baloo 2"';
      c.fillText("TOOTHPASTE", x, 686);
    }
  });

export const oilLabel = () =>
  canvasTexture(1024, 512, (c) => {
    c.fillStyle = "#f3e3b4";
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = "#2f6b34";
    c.fillRect(0, 0, 1024, 70);
    c.fillRect(0, 442, 1024, 70);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '800 180px "Baloo 2"';
    for (const x of [256, 768]) c.fillText("सरसों", x, 270);
  });
