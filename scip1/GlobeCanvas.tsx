import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCw } from 'lucide-react';
import { BIOME_META, MAX_SPINS, type SpinSample } from '../types/globe';
import { buildEarthMapAssets } from '../utils/earthMap';
import { soundEffects } from '../utils/sound';

interface GlobeCanvasProps {
  spinCount: number;
  isComplete: boolean;
  onSpinStart?: () => void;
  onSpinComplete: (sample: SpinSample) => void;
}

const EARTH_RADIUS = 2.0;
const SPIN_DURATION_SEC = 3.2;

const _deltaQuat = new THREE.Quaternion();
const _dragAxis = new THREE.Vector3();
const _spinAxis = new THREE.Vector3();
const _ndcCenter = new THREE.Vector2(0, 0);
const _raycaster = new THREE.Raycaster();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createStarfield(): THREE.Points {
  const count = 1600;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 26 + Math.random() * 20;

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const brightness = 0.55 + Math.random() * 0.45;
    const tint = Math.random();
    if (tint < 0.25) {
      colors[i * 3] = 1.0 * brightness;
      colors[i * 3 + 1] = 0.92 * brightness;
      colors[i * 3 + 2] = 0.8 * brightness;
    } else if (tint < 0.55) {
      colors[i * 3] = 0.78 * brightness;
      colors[i * 3 + 1] = 0.88 * brightness;
      colors[i * 3 + 2] = 1.0 * brightness;
    } else {
      colors[i * 3] = 0.94 * brightness;
      colors[i * 3 + 1] = 0.96 * brightness;
      colors[i * 3 + 2] = 1.0 * brightness;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.82,
    sizeAttenuation: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function GlobeCanvas({
  spinCount,
  isComplete,
  onSpinStart,
  onSpinComplete,
}: GlobeCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [livePreview, setLivePreview] = useState<SpinSample | null>(null);

  const isCompleteRef = useRef(isComplete);
  isCompleteRef.current = isComplete;
  const onSpinStartRef = useRef(onSpinStart);
  onSpinStartRef.current = onSpinStart;
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  const triggerSpinRef = useRef<((axis: THREE.Vector3) => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const assets = buildEarthMapAssets();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x040811, 1);

    const initWidth = Math.max(container.clientWidth, 320);
    const initHeight = Math.max(container.clientHeight, 320);
    renderer.setSize(initWidth, initHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040811);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, initWidth / initHeight, 0.1, 100);
    const updateCameraDistance = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.position.set(0, 0, aspect < 0.95 ? 7.6 : 6.1);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    };
    updateCameraDistance(initWidth, initHeight);

    // Even, glare-free 3D globe illumination
    const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x334155, 1.55);
    scene.add(hemiLight);

    const sunDir = new THREE.Vector3(4.5, 3.0, 7.5).normalize();
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 0.95);
    keyLight.position.copy(sunDir).multiplyScalar(12);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.35);
    rimLight.position.set(-7.0, -2.5, -5.0);
    scene.add(rimLight);

    const starField = createStarfield();
    scene.add(starField);

    const earthGroup = new THREE.Group();
    earthGroup.rotation.set(0.26, 2.68, 0);
    scene.add(earthGroup);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const albedoTex = new THREE.CanvasTexture(assets.albedoCanvas);
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    albedoTex.anisotropy = maxAnisotropy;
    albedoTex.needsUpdate = true;

    const bumpTex = new THREE.CanvasTexture(assets.bumpCanvas);
    bumpTex.anisotropy = maxAnisotropy;
    bumpTex.needsUpdate = true;

    const roughTex = new THREE.CanvasTexture(assets.roughnessCanvas);
    roughTex.anisotropy = maxAnisotropy;
    roughTex.needsUpdate = true;

    const cloudsTex = new THREE.CanvasTexture(assets.cloudsCanvas);
    cloudsTex.colorSpace = THREE.SRGBColorSpace;
    cloudsTex.anisotropy = maxAnisotropy;
    cloudsTex.needsUpdate = true;

    // 1. Matte Storybook 3D Earth Surface Sphere (zero harsh reflections)
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 112, 72);
    const earthMat = new THREE.MeshStandardMaterial({
      map: albedoTex,
      bumpMap: bumpTex,
      bumpScale: 0.025,
      roughnessMap: roughTex,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.0,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // 2. Light Semi-Transparent Cloud Layer Sphere
    const cloudGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.011, 96, 64);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: 0.24,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.0,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthGroup.add(cloudMesh);

    // 3. Subtle Atmospheric Limb Glow
    const atmosGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.045, 64, 48);
    const atmosMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0x52b6ff) },
        uSunDir: { value: sunDir.clone() },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uSunDir;
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = pow(max(0.0, 0.62 - dot(vNormal, viewDir)), 4.2);
          float sunLit = smoothstep(-0.35, 0.75, dot(vWorldNormal, uSunDir));
          float alpha = clamp(rim * (0.14 + 0.28 * sunLit), 0.0, 0.34);
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
    const atmosphereMesh = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosphereMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const sampleCenterPoint = (): SpinSample | null => {
      earthGroup.updateMatrixWorld(true);
      _raycaster.setFromCamera(_ndcCenter, camera);
      const hits = _raycaster.intersectObject(earthMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        return assets.sampleAtUV(hits[0].uv.x, hits[0].uv.y);
      }
      return null;
    };

    setLivePreview(sampleCenterPoint());

    const spinState = {
      active: false,
      elapsed: 0,
      duration: SPIN_DURATION_SEC,
      totalAngle: Math.PI * 6,
      prevAngle: 0,
    };

    const dragState = {
      pointerId: -1,
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      totalDist: 0,
      velX: 0,
      velY: 0,
    };

    const startSpin = (axis: THREE.Vector3) => {
      if (isCompleteRef.current || spinState.active) return;
      _spinAxis.copy(axis).normalize();
      if (_spinAxis.lengthSq() < 0.0001) {
        _spinAxis.set(0, 1, 0);
      }

      const turns = 2.88 + Math.random() * 0.26;
      spinState.active = true;
      spinState.elapsed = 0;
      spinState.duration = SPIN_DURATION_SEC;
      spinState.totalAngle = turns * Math.PI * 2;
      spinState.prevAngle = 0;

      setIsSpinning(true);
      soundEffects.playSpinStart();
      onSpinStartRef.current?.();
    };

    triggerSpinRef.current = startSpin;

    const canvas = renderer.domElement;

    const handlePointerDown = (e: PointerEvent) => {
      if (isCompleteRef.current || spinState.active) return;
      if (dragState.active) return;
      dragState.active = true;
      dragState.pointerId = e.pointerId;
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      dragState.totalDist = 0;
      dragState.velX = 0;
      dragState.velY = 0;
      setIsDragging(true);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;

      const stepDist = Math.hypot(dx, dy);
      if (stepDist < 0.2) return;
      dragState.totalDist += stepDist;

      dragState.velX = dragState.velX * 0.45 + dx * 0.55;
      dragState.velY = dragState.velY * 0.45 + dy * 0.55;

      _dragAxis.set(dy, dx, 0).normalize();
      const angle = stepDist * 0.0072;
      _deltaQuat.setFromAxisAngle(_dragAxis, angle);
      earthGroup.quaternion.premultiply(_deltaQuat).normalize();
      setLivePreview(sampleCenterPoint());
    };

    const finishDrag = (e: PointerEvent) => {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      dragState.active = false;
      setIsDragging(false);
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }

      if (dragState.totalDist >= 10 && !isCompleteRef.current) {
        const netDx = dragState.lastX - dragState.startX;
        const netDy = dragState.lastY - dragState.startY;
        const useVel = Math.hypot(dragState.velX, dragState.velY) > 1.2;
        const dirX = useVel ? dragState.velX : netDx;
        const dirY = useVel ? dragState.velY : netDy;

        if (Math.hypot(dirX, dirY) > 0.5) {
          _dragAxis.set(dirY, dirX, 0).normalize();
          startSpin(_dragAxis);
        }
      }
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 280);
      updateCameraDistance(w, h);
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let sampleAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (spinState.active) {
        spinState.elapsed += dt;
        const t = Math.min(1, spinState.elapsed / spinState.duration);
        const eased = 1 - Math.pow(1 - t, 3.6);
        const currentAngle = eased * spinState.totalAngle;
        const deltaAngle = currentAngle - spinState.prevAngle;
        spinState.prevAngle = currentAngle;

        _deltaQuat.setFromAxisAngle(_spinAxis, deltaAngle);
        earthGroup.quaternion.premultiply(_deltaQuat).normalize();

        sampleAccum += dt;
        if (sampleAccum >= 0.08 || t >= 1) {
          sampleAccum = 0;
          const curSample = sampleCenterPoint();
          if (curSample) setLivePreview(curSample);
        }

        if (t >= 1) {
          spinState.active = false;
          setIsSpinning(false);
          const finalSample = sampleCenterPoint();
          if (finalSample) {
            setLivePreview(finalSample);
            soundEffects.playLockColor(finalSample.color);
            onSpinCompleteRef.current(finalSample);
          }
        }
      }

      // Gentle independent atmospheric cloud drift & distant star drift
      cloudMesh.rotation.y += dt * 0.012;
      starField.rotation.y += dt * 0.006;

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', finishDrag);
      canvas.removeEventListener('pointercancel', finishDrag);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      starField.geometry.dispose();
      (starField.material as THREE.Material).dispose();
      albedoTex.dispose();
      bumpTex.dispose();
      roughTex.dispose();
      cloudsTex.dispose();
      envTexture.dispose();
      renderer.dispose();

      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  const handleRandomSpin = () => {
    if (isComplete || isSpinning || !triggerSpinRef.current) return;
    const theta = Math.random() * Math.PI * 2;
    const zTilt = (Math.random() - 0.5) * 0.35;
    _spinAxis.set(Math.cos(theta), Math.sin(theta), zTilt).normalize();
    triggerSpinRef.current(_spinAxis);
  };

  const activeMeta = livePreview ? BIOME_META[livePreview.color] : null;

  return (
    <div className="relative w-full h-full flex flex-col bg-[#040811] overflow-hidden">
      <div
        ref={mountRef}
        className={`relative flex-1 w-full h-full ${
          isComplete ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#040811] text-slate-100 p-6 text-center z-30">
          <div className="max-w-sm border border-slate-700 bg-slate-900 rounded-2xl p-6">
            <h2 className="text-2xl font-bold mb-2">請重新整理頁面</h2>
          </div>
        </div>
      )}

      {/* Center Target Crosshair Reticle */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-10"
        aria-hidden="true"
      >
        <div className="relative flex items-center justify-center">
          <div
            className={`w-20 h-20 md:w-24 md:h-24 rounded-full border-3 transition-transform duration-200 flex items-center justify-center ${
              isSpinning
                ? 'border-amber-300/90 scale-110'
                : 'border-white/90 scale-100'
            }`}
          >
            <span className="absolute -top-2.5 w-1 h-4 bg-white" />
            <span className="absolute -bottom-2.5 w-1 h-4 bg-white" />
            <span className="absolute -left-2.5 h-1 w-4 bg-white" />
            <span className="absolute -right-2.5 h-1 w-4 bg-white" />
            <span
              className="w-4 h-4 rounded-full border-2 border-slate-950"
              style={{
                backgroundColor: activeMeta ? activeMeta.swatchHex : '#FFFFFF',
              }}
            />
          </div>
        </div>
      </div>

      {/* Top Simple Header */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between gap-3 z-20">
        <div className="bg-[#0B1220]/95 border border-slate-700 rounded-2xl px-5 py-3 flex items-center gap-3">
          <span className="font-mono-tabular text-2xl md:text-3xl font-bold text-white">
            第 {spinCount} / {MAX_SPINS} 次
          </span>
        </div>

        {activeMeta && (
          <div className="bg-[#0B1220]/95 border border-slate-700 rounded-2xl px-5 py-3 flex items-center gap-3">
            <span
              className="w-6 h-6 rounded-md border-2 border-white/50 shrink-0"
              style={{ backgroundColor: activeMeta.swatchHex }}
            />
            <span className={`text-2xl md:text-3xl font-bold ${activeMeta.textClass}`}>
              {activeMeta.name}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Prompt & Button */}
      <div className="absolute bottom-5 left-4 right-4 flex flex-col sm:flex-row items-center justify-between gap-3 z-20 pointer-events-none">
        <div className="bg-[#0B1220]/95 border border-slate-700 rounded-2xl px-5 py-3 text-lg md:text-xl font-bold text-white pointer-events-auto">
          {isComplete
            ? '轉完 20 次啦！'
            : isSpinning
              ? '轉動中⋯⋯'
              : '用手指撥動地球！'}
        </div>

        <button
          type="button"
          onClick={handleRandomSpin}
          disabled={isSpinning || isComplete}
          className="pointer-events-auto shrink-0 min-h-[58px] px-7 py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 active:scale-[0.97] disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xl md:text-2xl flex items-center gap-3 border border-sky-400/40 transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        >
          <RotateCw className={`w-6 h-6 ${isSpinning ? 'animate-spin' : ''}`} />
          <span>{isSpinning ? '轉動中' : isComplete ? '完成啦' : '轉一轉！'}</span>
        </button>
      </div>
    </div>
  );
}
