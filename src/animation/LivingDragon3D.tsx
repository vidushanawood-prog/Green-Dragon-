import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DRAGON_EYE_WALLPAPER } from '../assets/wallpapers';
import type { DragonQuality } from '../types/browser';

interface LivingDragon3DProps {
  quality: DragonQuality;
  intensity: number;
  paused?: boolean;
  batterySaver?: boolean;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function LivingDragon3D({
  quality,
  intensity,
  paused = false,
  batterySaver = false,
}: LivingDragon3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container || paused) return;

    const isSoftware = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware && quality !== 'low',
        alpha: true,
        powerPreference: batterySaver ? 'low-power' : 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const dprCap = batterySaver || isSoftware ? 1 : quality === 'high' ? 1.75 : 1.25;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010704, 0.085);

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0.55, 8.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Cinematic 3-point emerald lighting
    const hemi = new THREE.HemisphereLight(0x86efac, 0x02120b, 0.7);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0x4ade80, 2.2);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa3e635, 1.8);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const underGlow = new THREE.PointLight(0x10b981, 4.5, 14);
    underGlow.position.set(0, -1.8, 2.5);
    scene.add(underGlow);

    // Shared PBR materials for articulated obsidian-emerald dragon
    const scaleMat = new THREE.MeshStandardMaterial({
      color: 0x07261a,
      metalness: 0.76,
      roughness: 0.28,
      emissive: 0x042f1e,
      emissiveIntensity: 0.35,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      metalness: 0.5,
      roughness: 0.2,
      emissive: 0x22c55e,
      emissiveIntensity: 1.4,
    });
    const wingMembraneMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      metalness: 0.35,
      roughness: 0.45,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xbef264 });

    const geometries: THREE.BufferGeometry[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };

    const dragonRoot = new THREE.Group();
    dragonRoot.position.set(0, 0.35, 0);
    scene.add(dragonRoot);

    // Torso / Chest with breathing scale
    const torsoGroup = new THREE.Group();
    dragonRoot.add(torsoGroup);
    const chestGeo = trackGeo(new THREE.OctahedronGeometry(0.92, 1));
    chestGeo.scale(0.85, 0.72, 1.45);
    const chestMesh = new THREE.Mesh(chestGeo, scaleMat);
    torsoGroup.add(chestMesh);

    // Articulated Neck + Horned Head
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.35, 1.05);
    torsoGroup.add(neckGroup);

    const neckSegGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 0.85, 6));
    neckSegGeo.rotateX(Math.PI * 0.32);
    const neckMesh = new THREE.Mesh(neckSegGeo, scaleMat);
    neckMesh.position.set(0, 0.28, 0.32);
    neckGroup.add(neckMesh);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.65, 0.78);
    neckGroup.add(headGroup);

    const skullGeo = trackGeo(new THREE.ConeGeometry(0.46, 1.28, 6));
    skullGeo.rotateX(Math.PI / 2);
    const skull = new THREE.Mesh(skullGeo, scaleMat);
    skull.position.set(0, 0, 0.25);
    headGroup.add(skull);

    // Swept obsidian horns
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.95, 5));
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(hornGeo, spineMat);
      horn.position.set(side * 0.28, 0.26, -0.22);
      horn.rotation.set(-0.95, 0, -side * 0.32);
      headGroup.add(horn);
    }

    // Glowing emerald eyes
    const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));
    eyeGeo.scale(0.55, 1.15, 0.75);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.24, 0.08, 0.42);
      headGroup.add(eye);
    }

    // Articulated Swept Wings (Left & Right)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(1.5, 0.85);
    wingShape.lineTo(3.15, 0.45);
    wingShape.lineTo(2.45, -0.55);
    wingShape.lineTo(1.45, -0.35);
    wingShape.lineTo(0.7, -0.95);
    wingShape.closePath();
    const wingGeo = trackGeo(new THREE.ShapeGeometry(wingShape));
    const wingBoneGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.075, 3.1, 5));
    wingBoneGeo.rotateZ(-Math.PI / 2);

    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(-0.55, 0.32, 0.1);
    torsoGroup.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(0.55, 0.32, 0.1);
    torsoGroup.add(rightWingPivot);

    const buildWing = (pivot: THREE.Group, flip: number) => {
      const holder = new THREE.Group();
      holder.scale.x = flip;
      const membrane = new THREE.Mesh(wingGeo, wingMembraneMat);
      membrane.rotation.x = -0.18;
      holder.add(membrane);

      const bone = new THREE.Mesh(wingBoneGeo, spineMat);
      bone.position.set(1.5, 0.48, 0.04);
      bone.rotation.z = 0.2;
      holder.add(bone);
      pivot.add(holder);
    };
    buildWing(rightWingPivot, 1);
    buildWing(leftWingPivot, -1);

    // Undulating Serpentine Tail Segments with glowing dorsal spines
    const tailSegments: THREE.Group[] = [];
    const segCount = quality === 'low' ? 6 : 9;
    let parentTail: THREE.Object3D = torsoGroup;
    for (let i = 0; i < segCount; i += 1) {
      const segPivot = new THREE.Group();
      segPivot.position.set(0, i === 0 ? -0.05 : 0, i === 0 ? -1.15 : -0.62);
      const r = Math.max(0.08, 0.44 - i * 0.04);
      const segGeo = trackGeo(new THREE.ConeGeometry(r, 0.72, 6));
      segGeo.rotateX(-Math.PI / 2);
      const segMesh = new THREE.Mesh(segGeo, scaleMat);
      segMesh.position.z = -0.32;
      segPivot.add(segMesh);

      const finGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.34 - i * 0.02, 4));
      const fin = new THREE.Mesh(finGeo, spineMat);
      fin.position.set(0, r * 0.85, -0.25);
      fin.rotation.x = -0.45;
      segPivot.add(fin);

      parentTail.add(segPivot);
      tailSegments.push(segPivot);
      parentTail = segPivot;
    }

    // Orbiting emerald energy particles (InstancedMesh)
    const particleCount = quality === 'high' ? 85 : quality === 'medium' ? 50 : 24;
    const nodeGeo = trackGeo(new THREE.OctahedronGeometry(0.045, 0));
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const instanced = new THREE.InstancedMesh(nodeGeo, nodeMat, particleCount);
    const seeds = Array.from({ length: particleCount }, () => ({
      radius: 2.2 + Math.random() * 3.8,
      angle: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.55,
      yBase: (Math.random() - 0.5) * 3.8,
      scale: 0.5 + Math.random() * 1.1,
    }));
    scene.add(instanced);

    const dummy = new THREE.Object3D();
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const speedFactor = Math.max(0.25, Math.min(1.4, intensity / 75));
    let rafId = 0;
    let lastDraw = 0;
    let disposed = false;
    const minMs = isSoftware || batterySaver ? 48 : quality === 'low' ? 33 : 16;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || now - lastDraw < minMs) return;
      lastDraw = now;

      const t = now * 0.001 * speedFactor;

      // Natural dragon hover & breathing cycle
      dragonRoot.position.y = 0.35 + Math.sin(t * 1.15) * 0.24;
      dragonRoot.rotation.y = THREE.MathUtils.damp(
        dragonRoot.rotation.y,
        pointer.x * 0.42 + Math.sin(t * 0.4) * 0.16,
        3.2,
        0.04
      );
      dragonRoot.rotation.x = THREE.MathUtils.damp(
        dragonRoot.rotation.x,
        pointer.y * 0.18 + Math.cos(t * 0.6) * 0.06,
        3.2,
        0.04
      );

      // Breathing torso dilation
      const breath = 1 + Math.sin(t * 1.6) * 0.055;
      chestMesh.scale.set(0.85 * breath, 0.72 * breath, 1.45);

      // Head tracks pointer subtly
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, pointer.x * 0.45, 4, 0.05);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, pointer.y * 0.28, 4, 0.05);

      // Majestic wing flap
      const flap = Math.sin(t * 2.15);
      rightWingPivot.rotation.z = flap * 0.52 + 0.12;
      rightWingPivot.rotation.y = -0.18 + Math.cos(t * 2.15) * 0.15;
      leftWingPivot.rotation.z = -flap * 0.52 - 0.12;
      leftWingPivot.rotation.y = 0.18 - Math.cos(t * 2.15) * 0.15;

      // Serpentine tail undulation
      for (let i = 0; i < tailSegments.length; i += 1) {
        const seg = tailSegments[i];
        seg.rotation.y = Math.sin(t * 2.2 - i * 0.55) * 0.22;
        seg.rotation.x = Math.cos(t * 1.6 - i * 0.42) * 0.11;
      }

      // Orbiting emerald energy trails
      for (let i = 0; i < seeds.length; i += 1) {
        const s = seeds[i];
        const a = s.angle + t * s.speed;
        dummy.position.set(
          Math.cos(a) * s.radius,
          s.yBase + Math.sin(t * 1.3 + i) * 0.45,
          Math.sin(a) * s.radius * 0.65 - 0.8
        );
        dummy.rotation.set(a, t, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      }
      instanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      for (const g of geometries) g.dispose();
      scaleMat.dispose();
      spineMat.dispose();
      wingMembraneMat.dispose();
      eyeMat.dispose();
      nodeMat.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [quality, intensity, paused, batterySaver]);

  if (fallback || paused) {
    return (
      <img
        src={DRAGON_EYE_WALLPAPER}
        alt=""
        className="h-full w-full object-cover object-[46%_26%] opacity-75"
      />
    );
  }

  return <div ref={hostRef} className="h-full w-full" />;
}
