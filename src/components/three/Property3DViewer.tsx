import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Layers,
  Eye,
  Home,
  Play,
  Pause,
} from 'lucide-react';
import type { Property } from '../../types';

interface Property3DViewerProps {
  property: Property;
}

/**
 * Interactive Realistic 3D Property Model Viewer (Section 6B)
 * Supports:
 * - Drag 360-degree rotation + pinch/button Zoom In & Out
 * - Exterior View vs. Interior Walkthrough camera modes
 * - Floor-wise slicing (All Floors, Ground Floor, Upper Level, Roof/Penthouse)
 * - Day & Night realistic PBR lighting toggle
 * - Auto-orbit toggle & Fullscreen Mode
 */
export const Property3DViewer: React.FC<Property3DViewerProps> = ({ property }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const [lighting, setLighting] = useState<'night' | 'day'>('night');
  const [cameraView, setCameraView] = useState<'exterior' | 'interior'>('exterior');
  const [floorFilter, setFloorFilter] = useState<'all' | 'ground' | 'upper'>('all');
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const controlsRef = useRef({
    theta: 0.65,
    phi: 0.42,
    radius: 15,
    targetTheta: 0.65,
    targetPhi: 0.42,
    targetRadius: 15,
    lookAt: new THREE.Vector3(0, 2.2, 0),
    targetLookAt: new THREE.Vector3(0, 2.2, 0),
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoRotate: true,
  });

  const sceneRefs = useRef<{
    scene?: THREE.Scene;
    ambient?: THREE.AmbientLight;
    sun?: THREE.DirectionalLight;
    interiorLights?: THREE.PointLight[];
    upperGroup?: THREE.Group;
    roofGroup?: THREE.Group;
  }>({});

  useEffect(() => {
    controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // React to Day/Night toggle
  useEffect(() => {
    const { scene, ambient, sun, interiorLights } = sceneRefs.current;
    if (!scene || !ambient || !sun) return;
    if (lighting === 'day') {
      scene.background = new THREE.Color('#DCE7F4');
      scene.fog = new THREE.FogExp2('#DCE7F4', 0.014);
      ambient.color.set('#FFF8EB');
      ambient.intensity = 1.45;
      sun.color.set('#FFF2D6');
      sun.intensity = 3.2;
      sun.position.set(14, 18, 12);
      interiorLights?.forEach((l) => (l.intensity = 4));
    } else {
      scene.background = new THREE.Color('#070914');
      scene.fog = new THREE.FogExp2('#070914', 0.025);
      ambient.color.set('#2B365E');
      ambient.intensity = 0.72;
      sun.color.set('#A5B4FC');
      sun.intensity = 1.1;
      sun.position.set(-12, 14, -8);
      interiorLights?.forEach((l) => (l.intensity = 22));
    }
  }, [lighting]);

  // React to Exterior / Interior camera switch
  useEffect(() => {
    const c = controlsRef.current;
    if (cameraView === 'interior') {
      setAutoRotate(false);
      c.targetRadius = 4.6;
      c.targetPhi = 0.14;
      c.targetTheta = 0.28;
      c.targetLookAt.set(0.8, 1.5, -0.4);
    } else {
      c.targetRadius = 15.2;
      c.targetPhi = 0.42;
      c.targetLookAt.set(0, 2.2, 0);
    }
  }, [cameraView]);

  // React to Floor-wise slicing
  useEffect(() => {
    const { upperGroup, roofGroup } = sceneRefs.current;
    if (!upperGroup || !roofGroup) return;
    if (floorFilter === 'ground') {
      upperGroup.visible = false;
      roofGroup.visible = false;
    } else if (floorFilter === 'upper') {
      upperGroup.visible = true;
      roofGroup.visible = false;
    } else {
      upperGroup.visible = true;
      roofGroup.visible = true;
    }
  }, [floorFilter]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const width = el.clientWidth || 720;
    const height = el.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070914');
    scene.fog = new THREE.FogExp2('#070914', 0.025);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight('#2B365E', 0.72);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight('#A5B4FC', 1.1);
    sun.position.set(-12, 14, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    scene.add(sun);

    const interiorLight1 = new THREE.PointLight('#FFD082', 22, 15);
    interiorLight1.position.set(1.2, 2.2, 0);
    scene.add(interiorLight1);

    const interiorLight2 = new THREE.PointLight('#FFE2A8', 18, 14);
    interiorLight2.position.set(-2.4, 4.4, -0.5);
    scene.add(interiorLight2);

    const poolGlow = new THREE.PointLight('#38BDF8', 12, 12);
    poolGlow.position.set(3.4, 0.5, 4.0);
    scene.add(poolGlow);

    // PBR Materials
    const travertine = new THREE.MeshStandardMaterial({ color: '#E2D5C1', roughness: 0.44, metalness: 0.06 });
    const slate = new THREE.MeshStandardMaterial({ color: '#1B1F2E', roughness: 0.38, metalness: 0.25 });
    const brass = new THREE.MeshStandardMaterial({ color: '#D4B26E', roughness: 0.22, metalness: 0.9 });
    const wood = new THREE.MeshStandardMaterial({ color: '#7D573A', roughness: 0.52, metalness: 0.08 });
    const boucle = new THREE.MeshStandardMaterial({ color: '#F5EFE6', roughness: 0.85, metalness: 0.02 });
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#20324B',
      roughness: 0.06,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
      reflectivity: 0.95,
    });
    const water = new THREE.MeshPhysicalMaterial({
      color: '#0D2B42',
      roughness: 0.06,
      metalness: 0.78,
      clearcoat: 1,
    });
    const lawn = new THREE.MeshStandardMaterial({ color: '#1D3326', roughness: 0.9 });
    const glowStrip = new THREE.MeshStandardMaterial({
      color: '#FFE9C2',
      emissive: '#F2BE68',
      emissiveIntensity: 2.0,
    });

    const preset = property.model_3d_preset || 'villa';
    const isTower = preset === 'commercial' || preset === 'penthouse';

    // Ground & Site Landscaping
    const siteBase = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 14), slate);
    siteBase.position.y = -0.2;
    siteBase.receiveShadow = true;
    scene.add(siteBase);

    const gardenPatch = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 12.6), lawn);
    gardenPatch.position.set(-6.2, 0.04, 0);
    gardenPatch.receiveShadow = true;
    scene.add(gardenPatch);

    // Infinity Pool
    const pool = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.12, 3.8), water);
    pool.position.set(3.2, 0.04, 4.1);
    scene.add(pool);

    // GROUND FLOOR GROUP (with Interior Furniture visible on Floor Slice / Interior Walkthrough!)
    const groundGroup = new THREE.Group();
    scene.add(groundGroup);

    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.18, 6.8), travertine);
    floorSlab.position.set(0.4, 0.09, -0.5);
    floorSlab.receiveShadow = true;
    groundGroup.add(floorSlab);

    // Back & Side Structural Walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.7, 0.3), travertine);
    backWall.position.set(0.4, 1.45, -3.75);
    backWall.castShadow = true;
    groundGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.7, 6.8), slate);
    leftWall.position.set(-5.25, 1.45, -0.5);
    leftWall.castShadow = true;
    groundGroup.add(leftWall);

    // Front Panoramic Glass Facade
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.55, 0.1), glass);
    frontGlass.position.set(0.8, 1.45, 2.8);
    groundGroup.add(frontGlass);

    // Interior Living Salon Furniture (Sofa, Travertine Coffee Table, Kitchen Island, Gold Pendant!)
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.1), boucle);
    sofaBase.position.set(1.4, 0.45, -1.6);
    groundGroup.add(sofaBase);

    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 0.25), boucle);
    sofaBack.position.set(1.4, 0.85, -2.05);
    groundGroup.add(sofaBack);

    const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.32, 1.0), travertine);
    coffeeTable.position.set(1.4, 0.34, -0.1);
    groundGroup.add(coffeeTable);

    const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.92, 1.15), travertine);
    kitchenIsland.position.set(-2.6, 0.64, -1.2);
    groundGroup.add(kitchenIsland);

    const pendantLight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.08), glowStrip);
    pendantLight.position.set(1.4, 2.35, -0.1);
    groundGroup.add(pendantLight);

    // UPPER FLOOR GROUP (Toggleable for Floor-wise Inspection!)
    const upperGroup = new THREE.Group();
    scene.add(upperGroup);

    const level2Slab = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.34, 7.6), travertine);
    level2Slab.position.set(0.6, 2.95, -0.25);
    level2Slab.castShadow = true;
    upperGroup.add(level2Slab);

    const soffitLight = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.06, 0.08), glowStrip);
    soffitLight.position.set(0.6, 2.75, 3.52);
    upperGroup.add(soffitLight);

    const levelCount = isTower ? 3 : preset === 'bungalow' ? 0 : 1;
    for (let lv = 0; lv < Math.max(1, levelCount); lv++) {
      const yBase = 3.12 + lv * 2.75;
      const uBack = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.55, 0.3), travertine);
      uBack.position.set(0.2, yBase + 1.28, -3.2);
      uBack.castShadow = true;
      upperGroup.add(uBack);

      const uSide = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.55, 5.2), wood);
      uSide.position.set(-4.6, yBase + 1.28, -0.7);
      upperGroup.add(uSide);

      const uGlass = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.4, 0.1), glass);
      uGlass.position.set(0.2, yBase + 1.25, 1.85);
      upperGroup.add(uGlass);

      // Master bed platform on level 2
      if (lv === 0) {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 2.2), boucle);
        bed.position.set(-1.5, yBase + 0.25, -1.2);
        upperGroup.add(bed);
      }

      // Balcony glass railing
      const rail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 0.07), glass);
      rail.position.set(2.4, yBase + 0.45, 3.45);
      upperGroup.add(rail);

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.05, 0.1), brass);
      railTop.position.set(2.4, yBase + 0.88, 3.45);
      upperGroup.add(railTop);

      if (lv < levelCount - 1) {
        const midSlab = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 6.2), travertine);
        midSlab.position.set(0.2, yBase + 2.62, -0.4);
        upperGroup.add(midSlab);
      }
    }

    // ROOF GROUP
    const roofGroup = new THREE.Group();
    scene.add(roofGroup);
    const roofY = 3.12 + Math.max(1, levelCount) * 2.75;
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.34, 6.8), travertine);
    roofSlab.position.set(0.4, roofY, -0.4);
    roofSlab.castShadow = true;
    roofGroup.add(roofSlab);

    const roofBrass = new THREE.Mesh(new THREE.BoxGeometry(11.88, 0.09, 6.88), brass);
    roofBrass.position.set(0.4, roofY + 0.2, -0.4);
    roofGroup.add(roofBrass);

    // Sculptural Landscaping Trees
    const treeMat = new THREE.MeshStandardMaterial({ color: '#284532', roughness: 0.82 });
    [[-6.4, 3.5], [-6.6, -2.5], [7.2, 1.5], [7.2, -3.0]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.2, 8), wood);
      trunk.position.set(tx, 0.6, tz);
      scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.3, 8), treeMat);
      crown.position.set(tx, 2.1, tz);
      crown.castShadow = true;
      scene.add(crown);
    });

    sceneRefs.current = {
      scene,
      ambient,
      sun,
      interiorLights: [interiorLight1, interiorLight2],
      upperGroup,
      roofGroup,
    };

    // Pointer Drag Orbit + Wheel Zoom
    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      controlsRef.current.dragging = true;
      controlsRef.current.lastX = e.clientX;
      controlsRef.current.lastY = e.clientY;
      setAutoRotate(false);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!controlsRef.current.dragging) return;
      const dx = e.clientX - controlsRef.current.lastX;
      const dy = e.clientY - controlsRef.current.lastY;
      controlsRef.current.lastX = e.clientX;
      controlsRef.current.lastY = e.clientY;
      controlsRef.current.targetTheta -= dx * 0.008;
      controlsRef.current.targetPhi = Math.max(0.08, Math.min(1.25, controlsRef.current.targetPhi + dy * 0.006));
    };
    const onPointerUp = () => {
      controlsRef.current.dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      controlsRef.current.targetRadius = Math.max(4, Math.min(26, controlsRef.current.targetRadius + e.deltaY * 0.012));
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const c = controlsRef.current;
      if (c.autoRotate && !c.dragging) {
        c.targetTheta += 0.0045;
      }
      c.theta += (c.targetTheta - c.theta) * 0.09;
      c.phi += (c.targetPhi - c.phi) * 0.09;
      c.radius += (c.targetRadius - c.radius) * 0.09;
      c.lookAt.lerp(c.targetLookAt, 0.09);

      camera.position.x = c.lookAt.x + c.radius * Math.cos(c.phi) * Math.sin(c.theta);
      camera.position.y = c.lookAt.y + c.radius * Math.sin(c.phi);
      camera.position.z = c.lookAt.z + c.radius * Math.cos(c.phi) * Math.cos(c.theta);
      camera.lookAt(c.lookAt);

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 720;
      const h = el.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (dom.parentNode === el) el.removeChild(dom);
    };
  }, [property.id, property.model_3d_preset]);

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const resetCamera = () => {
    setCameraView('exterior');
    setFloorFilter('all');
    controlsRef.current.targetTheta = 0.65;
    controlsRef.current.targetPhi = 0.42;
    controlsRef.current.targetRadius = 15.2;
    controlsRef.current.targetLookAt.set(0, 2.2, 0);
    setAutoRotate(true);
  };

  return (
    <div
      ref={wrapperRef}
      className="relative w-full h-[460px] sm:h-[540px] rounded-3xl overflow-hidden bg-[#070914] border border-[#C9A96E]/25 select-none"
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Left Architectural Spec Badge */}
      <div className="absolute top-4 left-4 z-10 glass-dark rounded-2xl px-3.5 py-2 border border-white/10">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#E2C792]">
          Interactive 3D Model • {property.code}
        </p>
        <p className="text-xs text-white/85 font-medium">
          Drag to Orbit 360° • Scroll to Zoom
        </p>
      </div>

      {/* Top Right Lighting + Fullscreen Controls */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLighting((l) => (l === 'night' ? 'day' : 'night'))}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium glass-dark border border-white/15 text-white hover:border-[#C9A96E]"
        >
          {lighting === 'night' ? <Sun className="w-3.5 h-3.5 text-[#E2C792]" /> : <Moon className="w-3.5 h-3.5 text-purple-300" />}
          <span>{lighting === 'night' ? 'Day Light' : 'Night Light'}</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Toggle Fullscreen"
          className="p-2 rounded-xl glass-dark border border-white/15 text-white hover:border-[#C9A96E]"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Bottom Interactive Toolbar: Exterior/Interior, Floor Slice, Zoom, Orbit, Reset */}
      <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 glass-dark rounded-2xl p-1.5 border border-white/12">
          <button
            type="button"
            onClick={() => setCameraView('exterior')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              cameraView === 'exterior' ? 'bg-[#C9A96E] text-black' : 'text-white/75 hover:text-white'
            }`}
          >
            <Home className="w-3.5 h-3.5" /> Exterior
          </button>
          <button
            type="button"
            onClick={() => setCameraView('interior')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              cameraView === 'interior' ? 'bg-[#C9A96E] text-black' : 'text-white/75 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Interior Walkthrough
          </button>

          <span className="h-4 w-[1px] bg-white/15 mx-1" />

          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/45 px-1.5">
            <Layers className="w-3 h-3" /> Floors:
          </span>
          {(['all', 'ground', 'upper'] as const).map((fl) => (
            <button
              key={fl}
              type="button"
              onClick={() => setFloorFilter(fl)}
              className={`px-2.5 py-1 rounded-lg text-[11px] capitalize transition-all ${
                floorFilter === fl ? 'bg-purple-600 text-white font-semibold' : 'text-white/65 hover:text-white'
              }`}
            >
              {fl === 'all' ? 'All' : fl === 'ground' ? 'Ground' : 'Upper'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 glass-dark rounded-2xl p-1.5 border border-white/12">
          <button
            type="button"
            onClick={() => (controlsRef.current.targetRadius = Math.max(4, controlsRef.current.targetRadius - 2.4))}
            title="Zoom In"
            className="p-2 rounded-xl hover:bg-white/10 text-white"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => (controlsRef.current.targetRadius = Math.min(26, controlsRef.current.targetRadius + 2.4))}
            title="Zoom Out"
            className="p-2 rounded-xl hover:bg-white/10 text-white"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            title={autoRotate ? 'Pause 360° Orbit' : 'Resume 360° Orbit'}
            className="p-2 rounded-xl hover:bg-white/10 text-[#E2C792]"
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={resetCamera}
            title="Reset Camera"
            className="p-2 rounded-xl hover:bg-white/10 text-white/80"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
