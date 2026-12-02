/**
 * Один стеклянный кубик (модель из Blender) для сцены лекции: бросок, отскоки и остановка на нужной грани.
 * Каждый новый throwId запускает бросок к значению value; по окончании вызывается onLanded.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { disposeScene } from '../lectures/three-utils';
import dieUrl from '../../assets/models/die.glb?url';

// Нормаль грани (в осях модели) для каждого значения — как в Dice3D.
const FACE: Record<number, THREE.Vector3> = {
  1: new THREE.Vector3(0, 1, 0),
  6: new THREE.Vector3(0, -1, 0),
  2: new THREE.Vector3(1, 0, 0),
  5: new THREE.Vector3(-1, 0, 0),
  3: new THREE.Vector3(0, 0, -1),
  4: new THREE.Vector3(0, 0, 1),
};
const UP = new THREE.Vector3(0, 1, 0);
const SIZE = 1.35;
const REST = SIZE / 2;

function faceUp(value: number, yaw: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(FACE[value], UP);
  return new THREE.Quaternion().setFromAxisAngle(UP, yaw).multiply(q);
}

/** Перекраска под общий стиль: синее стекло с лаком, хромовые точки. */
function restyle(root: THREE.Object3D) {
  const body = new THREE.MeshPhysicalMaterial({
    color: 0x5a6bff,
    roughness: 0.12,
    metalness: 0,
    transmission: 0.55,
    thickness: 1.2,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.6,
    iridescenceIOR: 1.33,
    sheen: 1,
    sheenColor: new THREE.Color(0xff4fc8),
    sheenRoughness: 0.35,
    attenuationColor: new THREE.Color(0x2a35ff),
    attenuationDistance: 1.6,
  });
  // Точки — светлый хром с лёгким свечением: читаются и на проекторе.
  const pip = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.18, emissive: 0xffffff, emissiveIntensity: 0.45 });
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    const swap = (m: THREE.Material) => (m.name === 'DieBody' ? body : pip);
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
}

export function DieThrow3D({
  throwId,
  value,
  onLanded,
  motion,
  label,
}: {
  throwId: number;
  value: number | null;
  onLanded: () => void;
  /** false — кубик сразу встаёт на грань и не вращается в ожидании. */
  motion: boolean;
  label: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const motionRef = useRef(motion);
  motionRef.current = motion;
  const api = useRef<{ throwTo: (value: number) => void } | null>(null);
  const landed = useRef(onLanded);
  landed.current = onLanded;
  const pending = useRef<number | null>(null);

  useEffect(() => {
    const el = host.current!;
    let alive = true;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.75;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(30, 1.4, 0.1, 100);
    camera.position.set(0.5, 3.9, 6.4);
    camera.lookAt(0, 0.75, 0);

    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(1.5, 9, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 6;
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
    scene.add(key);
    const blue = new THREE.PointLight(0x3d5cff, 30, 0, 1.6);
    blue.position.set(-4, 2.5, 1.5);
    scene.add(blue);
    const pink = new THREE.PointLight(0xff3dbd, 26, 0, 1.6);
    pink.position.set(4, 2, -1.5);
    scene.add(pink);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.32 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.3, 96),
      new THREE.MeshBasicMaterial({ color: 0x4a5cff, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.002;
    scene.add(pad);

    let die: THREE.Object3D | null = null;
    let anim: { t0: number; from: THREE.Vector3; q1: THREE.Quaternion; spin: THREE.Vector3; duration: number } | null = null;
    let idle = true;
    let raf = 0;

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || Math.round(w * 0.7);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const throwTo = (v: number) => {
      if (!die) {
        pending.current = v;
        return;
      }
      idle = false;
      const instant = !motionRef.current;
      anim = {
        t0: performance.now() / 1000,
        from: new THREE.Vector3(-3.6 + Math.random() * 0.8, 3.4, -1.4 + Math.random()),
        q1: faceUp(v, Math.random() * Math.PI * 2),
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        duration: instant ? 0.001 : 1.15,
      };
    };
    api.current = { throwTo };

    const tmp = new THREE.Quaternion();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now() / 1000;
      if (die && idle) {
        // До первого броска кубик висит над площадкой и медленно вращается (без движения — стоит).
        const t = motionRef.current ? now : 2.2;
        die.position.set(0, REST + 0.45 + Math.sin(t * 1.4) * 0.1, 0);
        die.rotation.set(t * 0.35, t * 0.5, 0.3);
      } else if (die && anim) {
        const t = Math.min(1, (now - anim.t0) / anim.duration);
        const e = 1 - (1 - t) ** 3;
        die.position.lerpVectors(anim.from, new THREE.Vector3(0, REST, 0), e);
        die.position.y = REST + Math.abs(Math.cos(t * Math.PI * 3.5)) * (anim.from.y - REST) * (1 - t) ** 2;
        tmp.setFromAxisAngle(anim.spin, (1 - e) * 13);
        die.quaternion.copy(anim.q1).premultiply(tmp);
        if (t >= 1) {
          anim = null;
          landed.current();
        }
      }
      pad.material.opacity = motionRef.current ? 0.35 + 0.2 * Math.sin(now * 2) : 0.45;
      renderer.render(scene, camera);
    };

    new GLTFLoader().load(dieUrl, (gltf) => {
      if (!alive) return;
      die = gltf.scene;
      restyle(die);
      die.scale.setScalar(SIZE);
      scene.add(die);
      if (pending.current !== null) {
        throwTo(pending.current);
        pending.current = null;
      }
    });
    loop();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      api.current = null;
      disposeScene(scene, renderer);
      el.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    if (throwId > 0 && value !== null) {
      if (api.current) api.current.throwTo(value);
      else pending.current = value;
    }
  }, [throwId]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={host} className="c-stage-3d" role="img" aria-label={label} />;
}
