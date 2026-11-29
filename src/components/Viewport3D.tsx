import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrigamiParams, ViewMode } from '../types/origami';
import { MATERIALS } from '../constants/materials';
import { generateWaterbombGeometry, getStressColor } from '../utils/origamiMath';

interface Viewport3DProps {
  params: OrigamiParams;
  viewMode: ViewMode;
  onCameraPresetChange?: (preset: string) => void;
}

// Pre-allocated math helpers for zero-GC render loop
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export default function Viewport3D({ params, viewMode }: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  // Mesh and scene object references
  const facetMeshRef = useRef<THREE.Mesh | null>(null);
  const mountainLinesRef = useRef<THREE.LineSegments | null>(null);
  const valleyLinesRef = useRef<THREE.LineSegments | null>(null);
  const tendonLineRef = useRef<THREE.Line | null>(null);
  const eyeletsGroupRef = useRef<THREE.Group | null>(null);
  const latchMeshRef = useRef<THREE.Group | null>(null);

  const [activeCameraView, setActiveCameraView] = useState<'iso' | 'top' | 'front' | 'side'>('iso');

  // Software WebGL detection
  const isSoftwareGlRef = useRef<boolean>(false);

  useEffect(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGlRef.current = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } else {
      isSoftwareGlRef.current = true;
    }
  }, []);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color('#030712'); // Deep obsidian
    scene.fog = new THREE.FogExp2('#030712', 0.0016);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(42, width / height, 1, 2000);
    camera.position.set(220, 260, 320);
    cameraRef.current = camera;

    // 3. Renderer
    const isSw = isSoftwareGlRef.current;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      powerPreference: 'high-performance',
      alpha: false,
    });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // 4. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 1200;
    controls.minDistance = 40;
    controls.target.set(0, 0, 0);

    // 5. Studio Environment Map (PMREM RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 6. Lighting Rig (Key, Fill, Rim)
    const ambientLight = new THREE.AmbientLight('#94a3b8', 0.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight('#fffaf0', 2.0);
    keyLight.position.set(200, 350, 200);
    keyLight.castShadow = !isSw;
    if (keyLight.shadow) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 1000;
      const d = 250;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
    }
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight('#e2e8f0', '#090d16', 0.85);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.2);
    rimLight.position.set(-200, -100, -250);
    scene.add(rimLight);

    // 7. Ground Grid & Contact Shadow Plane
    const gridHelper = new THREE.GridHelper(600, 30, '#1e293b', '#0f172a');
    gridHelper.position.y = -60;
    scene.add(gridHelper);

    // Contact shadow radial circle
    const shadowGeo = new THREE.PlaneGeometry(350, 350);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0,0,0,0.45)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0.18)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -59.5;
    scene.add(shadowMesh);

    // 8. Main Facet Mesh
    const facetGeo = new THREE.BufferGeometry();
    const facetMat = new THREE.MeshPhysicalMaterial({
      color: '#cbd5e1',
      metalness: 0.5,
      roughness: 0.3,
      clearcoat: 0.2,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const facetMesh = new THREE.Mesh(facetGeo, facetMat);
    facetMesh.castShadow = !isSw;
    facetMesh.receiveShadow = !isSw;
    scene.add(facetMesh);
    facetMeshRef.current = facetMesh;

    // 9. Crease Lines (Mountain = Red, Valley = Blue)
    const mLinesMat = new THREE.LineBasicMaterial({
      color: '#ef4444',
      linewidth: 2,
      depthTest: true,
    });
    const mLines = new THREE.LineSegments(new THREE.BufferGeometry(), mLinesMat);
    scene.add(mLines);
    mountainLinesRef.current = mLines;

    const vLinesMat = new THREE.LineBasicMaterial({
      color: '#3b82f6',
      linewidth: 2,
      depthTest: true,
    });
    const vLines = new THREE.LineSegments(new THREE.BufferGeometry(), vLinesMat);
    scene.add(vLines);
    valleyLinesRef.current = vLines;

    // 10. Tendon Path Cable
    const tendonMat = new THREE.LineBasicMaterial({
      color: '#06b6d4',
      linewidth: 3,
    });
    const tendonLine = new THREE.Line(new THREE.BufferGeometry(), tendonMat);
    scene.add(tendonLine);
    tendonLineRef.current = tendonLine;

    // Tendon Eyelets Group
    const eyeletsGroup = new THREE.Group();
    scene.add(eyeletsGroup);
    eyeletsGroupRef.current = eyeletsGroup;

    // 11. Over-Center Latch Pin Mesh
    const latchGroup = new THREE.Group();
    scene.add(latchGroup);
    latchMeshRef.current = latchGroup;

    // 12. Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // 13. Render Loop with software WebGL pacing
    let frameId = 0;
    let isDisposed = false;

    function tick() {
      if (isDisposed) return;
      controls.update();

      // Subtle pulse on tendon line if tendon actuation is selected
      if (tendonLineRef.current && tendonLineRef.current.visible) {
        const time = Date.now() * 0.003;
        const mat = tendonLineRef.current.material as THREE.LineBasicMaterial;
        mat.color.setHSL(0.52, 0.9, 0.45 + 0.15 * Math.sin(time));
      }

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    }
    tick();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      facetGeo.dispose();
      facetMat.dispose();
      mLinesMat.dispose();
      vLinesMat.dispose();
      tendonMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update Geometry & Materials when params change
  useEffect(() => {
    if (!facetMeshRef.current || !sceneRef.current) return;

    const geoData = generateWaterbombGeometry(params);
    const matSpec = MATERIALS[params.materialId] || MATERIALS.cfrp;

    // 1. Update Facet Geometry
    const facetGeo = facetMeshRef.current.geometry;
    facetGeo.setAttribute('position', new THREE.BufferAttribute(geoData.positions, 3));
    facetGeo.setAttribute('normal', new THREE.BufferAttribute(geoData.normals, 3));
    facetGeo.setIndex(new THREE.BufferAttribute(geoData.indices, 1));

    // Handle FEA vs PBR materials
    const facetMat = facetMeshRef.current.material as THREE.MeshPhysicalMaterial;

    if (viewMode === 'fea') {
      // Calculate vertex colors based on local stress
      const colors = new Float32Array(geoData.stressValues.length * 3);
      for (let i = 0; i < geoData.stressValues.length; i++) {
        const stress = geoData.stressValues[i];
        const [r, g, b] = getStressColor(stress, matSpec.yieldStrength);
        colors[i * 3] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;
      }
      facetGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      facetMat.vertexColors = true;
      facetMat.color.set('#ffffff');
      facetMat.roughness = 0.5;
      facetMat.metalness = 0.1;
    } else {
      facetMat.vertexColors = false;
      facetMat.color.set(matSpec.color);
      facetMat.metalness = matSpec.metalness;
      facetMat.roughness = matSpec.roughness;
      facetGeo.deleteAttribute('color');
    }

    facetGeo.computeBoundingSphere();
    facetGeo.attributes.position.needsUpdate = true;
    facetGeo.attributes.normal.needsUpdate = true;
    facetMat.needsUpdate = true;

    // 2. Update Mountain and Valley Crease Lines
    if (mountainLinesRef.current && valleyLinesRef.current) {
      const showCreases = viewMode === 'creases' || viewMode === 'pbr' || viewMode === 'fea';
      mountainLinesRef.current.visible = showCreases;
      valleyLinesRef.current.visible = showCreases;

      const mPos: number[] = [];
      const vPos: number[] = [];

      for (const c of geoData.creases) {
        if (c.type === 'mountain') {
          mPos.push(c.x1, c.y1, 0, c.x2, c.y2, 0); // or 3D positions
        } else {
          vPos.push(c.x1, c.y1, 0, c.x2, c.y2, 0);
        }
      }

      // Re-map creases to 3D positions for visual overlay
      // For precision, extract from positions array
      const mLinesGeo = mountainLinesRef.current.geometry;
      const vLinesGeo = valleyLinesRef.current.geometry;

      const mCoords: number[] = [];
      const vCoords: number[] = [];

      for (let i = 0; i < geoData.positions.length; i += 9) {
        // Sample cell edges
        const p1 = [geoData.positions[i], geoData.positions[i + 1], geoData.positions[i + 2]];
        const p2 = [geoData.positions[i + 3], geoData.positions[i + 4], geoData.positions[i + 5]];
        const p3 = [geoData.positions[i + 6], geoData.positions[i + 7], geoData.positions[i + 8]];

        if ((i / 9) % 2 === 0) {
          mCoords.push(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
          mCoords.push(p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
        } else {
          vCoords.push(p1[0], p1[1], p1[2], p3[0], p3[1], p3[2]);
        }
      }

      mLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(mCoords, 3));
      vLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(vCoords, 3));
      mLinesGeo.computeBoundingSphere();
      vLinesGeo.computeBoundingSphere();
    }

    // 3. Update Tendon Paths and Eyelets
    if (tendonLineRef.current && eyeletsGroupRef.current) {
      const isTendonActive = viewMode === 'tendons' || params.actuationMethod === 'tendon';
      tendonLineRef.current.visible = isTendonActive;
      eyeletsGroupRef.current.visible = isTendonActive;

      // Update tendon line points
      const tPoints: number[] = [];
      for (const pt of geoData.tendonPath) {
        tPoints.push(pt.x, pt.y, pt.z);
      }
      tendonLineRef.current.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tPoints, 3));
      tendonLineRef.current.geometry.computeBoundingSphere();

      // Clear old eyelets
      while (eyeletsGroupRef.current.children.length > 0) {
        const obj = eyeletsGroupRef.current.children[0];
        eyeletsGroupRef.current.remove(obj);
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      }

      // Add stainless steel eyelet rings along the tendon path
      if (isTendonActive) {
        const eyeletGeo = new THREE.TorusGeometry(2.4, 0.6, 8, 16);
        const eyeletMat = new THREE.MeshStandardMaterial({
          color: '#e2e8f0',
          metalness: 0.9,
          roughness: 0.2,
        });

        for (const pt of geoData.tendonPath) {
          const eyelet = new THREE.Mesh(eyeletGeo, eyeletMat);
          eyelet.position.set(pt.x, pt.y, pt.z);
          eyelet.rotation.x = Math.PI / 2;
          eyeletsGroupRef.current.add(eyelet);
        }
      }
    }

    // 4. Update Over-Center Latch Pin
    if (latchMeshRef.current) {
      // Clear previous latch children
      while (latchMeshRef.current.children.length > 0) {
        const obj = latchMeshRef.current.children[0];
        latchMeshRef.current.remove(obj);
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      }

      // Render 3D latch mechanism at designated center nodes
      for (const lp of geoData.latchPoints) {
        const latchPin = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.5, 8, 12),
          new THREE.MeshStandardMaterial({
            color: lp.locked ? '#10b981' : '#f59e0b',
            metalness: 0.9,
            roughness: 0.2,
          })
        );
        latchPin.position.set(lp.x, lp.y, lp.z + (lp.locked ? 0 : 4));
        latchPin.rotation.x = Math.PI / 2;

        const latchCollar = new THREE.Mesh(
          new THREE.TorusGeometry(3.2, 0.8, 8, 16),
          new THREE.MeshStandardMaterial({
            color: lp.locked ? '#059669' : '#64748b',
            metalness: 0.8,
            roughness: 0.3,
          })
        );
        latchCollar.position.set(lp.x, lp.y, lp.z);
        latchCollar.rotation.x = Math.PI / 2;

        latchMeshRef.current.add(latchPin);
        latchMeshRef.current.add(latchCollar);
      }
    }
  }, [params, viewMode]);

  // Camera preset transitions
  const setCameraView = (view: 'iso' | 'top' | 'front' | 'side') => {
    if (!cameraRef.current || !controlsRef.current) return;
    setActiveCameraView(view);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;

    switch (view) {
      case 'iso':
        cam.position.set(220, 260, 320);
        ctrl.target.set(0, 0, 0);
        break;
      case 'top':
        cam.position.set(0, 480, 0);
        ctrl.target.set(0, 0, 0);
        break;
      case 'front':
        cam.position.set(0, 0, 460);
        ctrl.target.set(0, 0, 0);
        break;
      case 'side':
        cam.position.set(460, 0, 0);
        ctrl.target.set(0, 0, 0);
        break;
    }
    cam.updateProjectionMatrix();
    ctrl.update();
  };

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      {/* 3D Canvas Mount Point */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating Camera Preset Controls (Unobtrusive Top-Right) */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5 p-1 bg-slate-900/80 border border-slate-800 rounded-lg backdrop-blur-md shadow-lg pointer-events-auto">
        <span className="text-[11px] font-medium text-slate-400 px-2">Camera</span>
        <button
          onClick={() => setCameraView('iso')}
          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            activeCameraView === 'iso' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Isometric
        </button>
        <button
          onClick={() => setCameraView('top')}
          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            activeCameraView === 'top' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Top Plan
        </button>
        <button
          onClick={() => setCameraView('front')}
          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            activeCameraView === 'front' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Front
        </button>
        <button
          onClick={() => setCameraView('side')}
          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            activeCameraView === 'side' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Side Elev
        </button>
      </div>

      {/* 3D Navigation Guide Cue (Bottom Left) */}
      <div className="absolute bottom-24 left-6 pointer-events-none text-[11px] text-slate-400 font-mono flex items-center gap-2">
        <span>Rotate: Left Click + Drag</span>
        <span aria-hidden="true">·</span>
        <span>Pan: Right Click + Drag</span>
        <span aria-hidden="true">·</span>
        <span>Zoom: Scroll</span>
      </div>
    </div>
  );
}
