import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildThumbnailObject,
  getCached3DThumbnail,
  render3DThumbnail,
  ThumbnailTarget,
  thumbnailKey,
} from '../game/thumbnails3d';
import { createMaterialPalette } from '../game/materials';
import { detectSoftwareWebGL } from '../game/renderer';
import { GameIcon, GameIconCategory } from '../game/iconSet';

interface Thumbnail3DProps {
  target: ThumbnailTarget;
  fallbackCategory: GameIconCategory;
  fallbackId: string;
  alt: string;
  className?: string;
  silhouette?: boolean;
}

export const Thumbnail3D: React.FC<Thumbnail3DProps> = ({
  target,
  fallbackCategory,
  fallbackId,
  alt,
  className = 'w-11 h-11',
  silhouette = false,
}) => {
  const key = thumbnailKey(target);
  const [url, setUrl] = useState<string | null>(() => getCached3DThumbnail(target));

  useEffect(() => {
    let active = true;
    const cached = getCached3DThumbnail(target);
    if (cached) {
      setUrl(cached);
      return;
    }
    setUrl(null);
    render3DThumbnail(target).then((res) => {
      if (active && res) setUrl(res);
    });
    return () => {
      active = false;
    };
  }, [key]);

  if (url) {
    return (
      <img
        src={url}
        alt={silhouette ? 'Locked Mystery Entry' : alt}
        draggable={false}
        className={`object-contain select-none ${silhouette ? 'brightness-0 opacity-45 contrast-200' : ''} ${className}`}
      />
    );
  }

  return (
    <div className={`flex items-center justify-center ${silhouette ? 'brightness-0 opacity-40' : ''} ${className}`}>
      <GameIcon category={fallbackCategory} id={fallbackId} className="w-[82%] h-[82%]" />
    </div>
  );
};

export const Codex3DViewer: React.FC<{
  target: ThumbnailTarget | null;
  fallbackCategory: GameIconCategory;
  fallbackId: string;
  locked?: boolean;
  className?: string;
}> = ({ target, fallbackCategory, fallbackId, locked = false, className = 'w-full h-48' }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (locked || !target) return;
    const el = mountRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoft = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({ antialias: !isSoft, alpha: true, powerPreference: 'default' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(160, el.clientWidth || 280);
    const height = Math.max(140, el.clientHeight || 190);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xffe7bd, 0x302216, 1.3);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff0d4, 1.95);
    keyLight.position.set(4.5, 6.5, 5.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x88b4e6, 0.75);
    rimLight.position.set(-4.5, 3, -4.5);
    scene.add(rimLight);

    const mats = createMaterialPalette();
    const pivot = new THREE.Group();
    const obj = buildThumbnailObject(target, mats);
    pivot.add(obj);
    scene.add(pivot);

    pivot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(pivot);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(0.8, size.x, size.y, size.z);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 120);
    const dist = (maxDim / 2) / Math.tan((36 * Math.PI) / 360) * 1.5;
    camera.position.set(center.x, center.y + dist * 0.44, center.z + dist * 0.94);
    camera.lookAt(center);

    let yaw = 0.45;
    let dragging = false;
    let lastX = 0;
    let disposed = false;
    let rafId = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.015;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const loop = () => {
      if (disposed) return;
      if (!dragging) yaw += 0.012;
      pivot.rotation.y = yaw;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      mats.dispose();
      renderer.dispose();
      if (dom.parentNode === el) el.removeChild(dom);
    };
  }, [locked, target ? thumbnailKey(target) : 'none']);

  if (locked || !target || webglFailed) {
    return (
      <div
        className={`rounded-xl border border-[#d4a145]/30 bg-gradient-to-b from-[#1e150f] to-[#110b08] flex flex-col items-center justify-center relative ${className}`}
      >
        <GameIcon
          category={fallbackCategory}
          id={fallbackId}
          className={`w-20 h-20 ${locked ? 'brightness-0 opacity-40' : ''}`}
        />
        {locked && (
          <span className="mt-2 px-2.5 py-0.5 rounded-lg bg-[#2b1d14] border border-[#d4a145]/30 text-[11px] font-bold text-[#e2a944]">
            ??? Undiscovered
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      title="Drag horizontally to rotate 3D model"
      className={`rounded-xl overflow-hidden border border-[#d4a145]/35 bg-gradient-to-b from-[#211711] to-[#120d0a] cursor-grab active:cursor-grabbing ${className}`}
    />
  );
};
