import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { fontsReady } from "../fonts";
import { counterTop, wallTexture } from "./textures";
import { visuals, type VisualName } from "./visuals";

/** Moves the whole 3D picture down (px), leaving clear wall behind the title. */
export const PICTURE_SHIFT = 130;

interface World {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (frame: number) => void;
}

function createWorld(canvas: HTMLCanvasElement, visual: VisualName, wall: string, w: number, h: number, shift: number): World {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.42;

  // The set: a painted kitchen wall behind a stone counter.
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshStandardMaterial({ map: wallTexture(wall), roughness: 0.92 }));
  back.position.set(0, 7, -3.6);
  back.receiveShadow = true;
  const stone = counterTop();
  const top = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 0.6, roughness: 0.42 }));
  top.rotation.x = -Math.PI / 2;
  top.position.z = 3.4;
  top.receiveShadow = true;
  scene.add(back, top);

  // Window light from the left, with a weak warm fill.
  const key = new THREE.SpotLight("#ffecd0", 370, 0, 0.5, 0.7, 2);
  key.position.set(-6, 9.5, 6.5);
  key.target.position.set(0, 0.8, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const fill = new THREE.PointLight("#ffb070", 22);
  fill.position.set(5, 3, 5);
  scene.add(key, key.target, fill);

  const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 60);
  camera.setViewOffset(w, h, 0, -shift, w, h);
  const update = visuals[visual]({ scene, camera });
  return { renderer, scene, camera, update };
}

export const Stage: React.FC<{ visual: VisualName; wall: string; shift?: number }> = ({ visual, wall, shift = PICTURE_SHIFT }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [handle] = useState(() => delayRender(`build ${visual}`));

  useEffect(() => {
    let made: World | null = null;
    let gone = false;
    fontsReady.then(() => {
      if (gone || !ref.current) return;
      made = createWorld(ref.current, visual, wall, width, height, shift);
      setWorld(made);
    });
    return () => {
      gone = true;
      made?.renderer.dispose();
      continueRender(handle);
    };
  }, [visual, wall, width, height, shift, handle]);

  React.useLayoutEffect(() => {
    if (!world) return;
    world.update(frame);
    world.renderer.render(world.scene, world.camera);
    continueRender(handle);
  }, [world, frame, handle]);

  return <canvas ref={ref} width={width} height={height} style={{ width, height }} />;
};
