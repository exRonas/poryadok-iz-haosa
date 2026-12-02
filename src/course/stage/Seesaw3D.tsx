/**
 * Качели в 3D: хромовая линейка 0…14 с одинаковыми стеклянными грузиками и опорой в точке pivot.
 * Наклон пропорционален перевесу Σ(xᵢ − опора) и доходит до цели с пружинкой; в равновесии опора светится.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { disposeScene } from '../lectures/three-utils';

const SCALE = 0.5; // единица линейки в метрах сцены
const MIN = 0;
const MAX = 14;
const LENGTH = (MAX - MIN) * SCALE + 0.6;
const X = (v: number) => (v - (MIN + MAX) / 2) * SCALE;
const BALL = 0.24;
const TIP = 0.62; // высота вершины опоры

function rulerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 96;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#0d0d14';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#c9ceff';
  g.textAlign = 'center';
  g.font = '600 44px Consolas, monospace';
  const px = (v: number) => ((X(v) + LENGTH / 2) / LENGTH) * canvas.width;
  for (let v = MIN; v <= MAX; v += 1) {
    g.fillRect(px(v) - 2, 0, 4, v % 2 === 0 ? 30 : 18);
    if (v % 2 === 0) g.fillText(String(v), px(v), 82);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function Seesaw3D({ values, pivot, motion, label }: { values: number[]; pivot: number; motion: boolean; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ values, pivot, motion });
  state.current = { values, pivot, motion };

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.8;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100);
    camera.position.set(0.4, 3.0, 10.5);
    camera.lookAt(0, 0.75, 0);

    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(2, 9, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 3, bottom: -3 });
    scene.add(key);
    const blue = new THREE.PointLight(0x3d5cff, 40, 0, 1.6);
    blue.position.set(-5, 2.5, 2);
    scene.add(blue);
    const pink = new THREE.PointLight(0xff3dbd, 34, 0, 1.6);
    pink.position.set(5, 2, -1);
    scene.add(pink);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.ShadowMaterial({ opacity: 0.3 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const chrome = new THREE.MeshStandardMaterial({ color: 0xf2f2ff, metalness: 1, roughness: 0.12 });
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0x5a6bff,
      roughness: 0.1,
      transmission: 0.5,
      thickness: 0.8,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      iridescence: 0.6,
      sheen: 1,
      sheenColor: new THREE.Color(0xff4fc8),
      attenuationColor: new THREE.Color(0x2a35ff),
      attenuationDistance: 1.2,
    });
    const glow = new THREE.MeshStandardMaterial({ color: 0xf2f2ff, metalness: 0.9, roughness: 0.15, emissive: 0x4a5cff, emissiveIntensity: 0 });

    // Опора: трёхгранная призма вершиной вверх.
    const fulcrum = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.42, TIP, 3, 1), glow);
    fulcrum.rotation.y = Math.PI / 6;
    fulcrum.castShadow = true;
    const fulcrumGroup = new THREE.Group();
    fulcrumGroup.add(fulcrum);
    fulcrum.position.y = TIP / 2;
    scene.add(fulcrumGroup);

    // Доска вращается вокруг вершины опоры: группа стоит в вершине, содержимое сдвинуто на −X(опоры).
    const hinge = new THREE.Group();
    scene.add(hinge);
    const board = new THREE.Group();
    hinge.add(board);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(LENGTH, 0.12, 0.7), chrome);
    beam.position.y = 0.06;
    beam.castShadow = true;
    board.add(beam);
    const scaleStrip = new THREE.Mesh(new THREE.PlaneGeometry(LENGTH, LENGTH / (2048 / 96)), new THREE.MeshBasicMaterial({ map: rulerTexture() }));
    scaleStrip.position.set(0, 0.06, 0.351);
    scaleStrip.scale.y = 0.12 / (LENGTH / (2048 / 96));
    board.add(scaleStrip);

    let balls: THREE.Mesh[] = [];
    const ballGeometry = new THREE.SphereGeometry(BALL, 48, 32);
    const syncBalls = () => {
      const vs = state.current.values;
      while (balls.length < vs.length) {
        const b = new THREE.Mesh(ballGeometry, glass);
        b.castShadow = true;
        board.add(b);
        balls.push(b);
      }
      while (balls.length > vs.length) board.remove(balls.pop()!);
      // Одинаковые значения встают друг на друга.
      const seen = new Map<number, number>();
      vs.forEach((v, i) => {
        const level = seen.get(v) ?? 0;
        seen.set(v, level + 1);
        balls[i].position.set(X(v), 0.12 + BALL + level * BALL * 2, 0);
      });
    };

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || Math.round(w * 0.45);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // На узком экране отъезжаем, чтобы линейка влезала целиком.
      const need = (LENGTH / 2 + 0.3) / (Math.tan(THREE.MathUtils.degToRad(14)) * camera.aspect);
      camera.position.z = Math.max(7.2, need);
      camera.position.y = 0.75 + camera.position.z * 0.22;
      camera.lookAt(0, 0.75, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let angle = 0;
    let velocity = 0;
    let shownPivot = state.current.pivot;
    let last = performance.now();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { values: vs, pivot: p, motion: m } = state.current;
      syncBalls();
      shownPivot = m ? shownPivot + (p - shownPivot) * Math.min(1, dt * 8) : p;
      const torque = vs.reduce((s, v) => s + (v - shownPivot), 0);
      const target = THREE.MathUtils.clamp(-0.035 * torque, -0.3, 0.3);
      if (m) {
        // Пружина с затуханием: доска качнётся и успокоится.
        velocity += ((target - angle) * 40 - velocity * 7) * dt;
        angle += velocity * dt;
      } else {
        angle = target;
        velocity = 0;
      }
      fulcrumGroup.position.x = X(shownPivot);
      hinge.position.set(X(shownPivot), TIP, 0);
      board.position.x = -X(shownPivot);
      hinge.rotation.z = angle;
      const balanced = Math.abs(torque) < 0.05;
      glow.emissiveIntensity += ((balanced ? 1.6 : 0) - glow.emissiveIntensity) * Math.min(1, dt * 6);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ballGeometry.dispose();
      disposeScene(scene, renderer);
      el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={host} className="c-stage-3d c-stage-3d--wide" role="img" aria-label={label} />;
}
