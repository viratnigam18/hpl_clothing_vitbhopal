import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Creates a seamless horizontal CanvasTexture for the orbiting HPL text ring.
 */
function createOrbitTextTexture(maxAnisotropy = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle hairline top & bottom tracks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(canvas.width, 34);
    ctx.moveTo(0, canvas.height - 34);
    ctx.lineTo(canvas.width, canvas.height - 34);
    ctx.stroke();

    // Crisp tracked typography repeated evenly around the cylinder
    const phrase = 'HPL   ·   HOSTEL PREMIER LEAGUE   ·   ';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 44px "Plus Jakarta Sans", "Inter", sans-serif';
    ctx.textBaseline = 'middle';

    const repeats = 3;
    const slotWidth = canvas.width / repeats;
    for (let i = 0; i < repeats; i++) {
      ctx.fillText(phrase, i * slotWidth + 24, canvas.height / 2 + 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a minimalist equirectangular CanvasTexture with the HPL mark for the inner sphere.
 */
function createSphereBrandTexture(maxAnisotropy = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle latitude guide lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    [156, 356].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    });

    // Repeated "HPL" monogram around the sphere equator
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 72px "Plus Jakarta Sans", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const positions = [128, 384, 640, 896];
    positions.forEach((x) => {
      ctx.fillText('HPL', x, canvas.height / 2);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * ScrollScene3D — Fixed full-viewport Three.js background that reacts dynamically
 * to page scroll progress, mouse parallax, and team accent color, featuring an
 * HPL-branded 3D sphere and orbiting HOSTEL PREMIER LEAGUE text ring.
 */
export default function ScrollScene3D({ accentColor = null }) {
  const containerRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const accentRef = useRef(accentColor);

  useEffect(() => {
    accentRef.current = accentColor;
  }, [accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    let frameId = null;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.9, 8.2);

    // 1. Flowing monochrome wireframe fabric grid
    const planeGeo = new THREE.PlaneGeometry(22, 14, 38, 24);
    const basePositions = new Float32Array(planeGeo.attributes.position.array);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0xa4a39c,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const fabricMesh = new THREE.Mesh(planeGeo, planeMat);
    fabricMesh.rotation.set(-0.78, 0, 0.12);
    fabricMesh.position.set(0.5, -0.6, -1.6);
    scene.add(fabricMesh);

    // 2. Architectural geometric rings + HPL-branded 3D sphere sculpture
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(2.1, 0.25, -0.4);
    scene.add(sculptureGroup);

    const outerRingGeo = new THREE.TorusGeometry(2.55, 0.012, 8, 96);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x111111,
      transparent: true,
      opacity: 0.14,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.set(0.65, 0.3, 0);
    sculptureGroup.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(1.78, 0.01, 8, 84);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x111111,
      transparent: true,
      opacity: 0.11,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.set(-0.45, 0.75, 0.25);
    sculptureGroup.add(innerRing);

    // Wireframe sphere shell
    const coreGeo = new THREE.IcosahedronGeometry(1.06, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x111111,
      wireframe: true,
      transparent: true,
      opacity: 0.09,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sculptureGroup.add(coreMesh);

    // Inner HPL-textured sphere wrap
    const sphereBrandTexture = createSphereBrandTexture(maxAnisotropy);
    const sphereBrandGeo = new THREE.SphereGeometry(0.98, 40, 28);
    const sphereBrandMat = new THREE.MeshBasicMaterial({
      map: sphereBrandTexture,
      color: 0x111111,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sphereBrandMesh = new THREE.Mesh(sphereBrandGeo, sphereBrandMat);
    sculptureGroup.add(sphereBrandMesh);

    // Orbiting "HPL · HOSTEL PREMIER LEAGUE" 3D text ring
    const orbitTextTexture = createOrbitTextTexture(maxAnisotropy);
    const orbitTextGeo = new THREE.CylinderGeometry(1.52, 1.52, 0.34, 80, 1, true);
    const orbitTextMat = new THREE.MeshBasicMaterial({
      map: orbitTextTexture,
      color: 0x111111,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const orbitTextRing = new THREE.Mesh(orbitTextGeo, orbitTextMat);
    orbitTextRing.rotation.set(0.24, 0, -0.14);
    sculptureGroup.add(orbitTextRing);

    // 3. Minimal floating dust particles
    const particleCount = 56;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 16;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x8a8a84,
      size: 0.04,
      transparent: true,
      opacity: 0.35,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Track normalized scroll + pointer parallax with exponential smoothing
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const updateScrollTarget = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };
    updateScrollTarget();

    const onPointerMove = (e) => {
      mouseTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    if (!prefersReduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    // Target & current colors for smooth team tint interpolation
    const neutralFabric = new THREE.Color(0xa4a39c);
    const neutralAccent = new THREE.Color(0x111111);
    const neutralParticle = new THREE.Color(0x8a8a84);
    const targetFabric = new THREE.Color();
    const targetAccent = new THREE.Color();
    const targetParticle = new THREE.Color();

    const startTime = performance.now();

    const renderFrame = () => {
      const t = prefersReduced ? 0.5 : (performance.now() - startTime) * 0.001;

      const activeHex = accentRef.current;
      if (activeHex) {
        targetFabric.set(activeHex);
        targetAccent.set(activeHex);
        targetParticle.set(activeHex);
      } else {
        targetFabric.copy(neutralFabric);
        targetAccent.copy(neutralAccent);
        targetParticle.copy(neutralParticle);
      }

      planeMat.color.lerp(targetFabric, 0.06);
      outerRingMat.color.lerp(targetAccent, 0.06);
      innerRingMat.color.lerp(targetAccent, 0.06);
      coreMat.color.lerp(targetAccent, 0.06);
      sphereBrandMat.color.lerp(targetAccent, 0.06);
      orbitTextMat.color.lerp(targetAccent, 0.06);
      particleMat.color.lerp(targetParticle, 0.06);

      const targetPlaneOpacity = activeHex ? 0.2 : 0.24;
      const targetRingOpacity = activeHex ? 0.22 : 0.14;
      const targetCoreOpacity = activeHex ? 0.15 : 0.09;
      const targetSphereBrandOpacity = activeHex ? 0.24 : 0.15;
      const targetOrbitTextOpacity = activeHex ? 0.36 : 0.24;

      planeMat.opacity += (targetPlaneOpacity - planeMat.opacity) * 0.06;
      outerRingMat.opacity += (targetRingOpacity - outerRingMat.opacity) * 0.06;
      innerRingMat.opacity += (targetRingOpacity * 0.85 - innerRingMat.opacity) * 0.06;
      coreMat.opacity += (targetCoreOpacity - coreMat.opacity) * 0.06;
      sphereBrandMat.opacity += (targetSphereBrandOpacity - sphereBrandMat.opacity) * 0.06;
      orbitTextMat.opacity += (targetOrbitTextOpacity - orbitTextMat.opacity) * 0.06;

      scrollCurrent += (scrollTarget - scrollCurrent) * 0.08;
      mouseX += (mouseTargetX - mouseX) * 0.045;
      mouseY += (mouseTargetY - mouseY) * 0.045;

      // Morph flowing fabric waves with time + scroll phase
      const pos = planeGeo.attributes.position;
      const arr = pos.array;
      const scrollPhase = scrollCurrent * Math.PI * 1.8;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = basePositions[i];
        const by = basePositions[i + 1];
        const w1 = Math.sin(bx * 0.42 + t * 0.65 + scrollPhase + mouseX * 0.6) * 0.44;
        const w2 = Math.cos(by * 0.48 + t * 0.5 - scrollPhase * 0.6 - mouseY * 0.5) * 0.34;
        arr[i + 2] = w1 + w2;
      }
      pos.needsUpdate = true;

      fabricMesh.rotation.z = 0.12 + scrollCurrent * 0.36 + mouseX * 0.06;
      fabricMesh.rotation.x = -0.78 + scrollCurrent * 0.24 + mouseY * 0.05;
      fabricMesh.position.y = -0.6 + scrollCurrent * 0.9;

      // Scroll-driven sculptural rings, HPL sphere & orbiting text ring
      sculptureGroup.position.x = 2.1 - scrollCurrent * 3.8 + mouseX * 0.25;
      sculptureGroup.position.y = 0.25 - scrollCurrent * 0.9 - mouseY * 0.18;
      const groupScale = 1 + Math.sin(scrollCurrent * Math.PI) * 0.24;
      sculptureGroup.scale.setScalar(groupScale);

      outerRing.rotation.x = 0.65 + scrollCurrent * 2.1 + t * 0.06;
      outerRing.rotation.y = 0.3 + scrollCurrent * 1.7 + t * 0.09;
      innerRing.rotation.x = -0.45 - scrollCurrent * 1.8 - t * 0.07;
      innerRing.rotation.y = 0.75 + scrollCurrent * 2.4 + t * 0.11;

      coreMesh.rotation.y = -scrollCurrent * 2.6 + t * 0.14;
      coreMesh.rotation.x = scrollCurrent * 1.4 + t * 0.08;

      sphereBrandMesh.rotation.y = coreMesh.rotation.y;
      sphereBrandMesh.rotation.x = coreMesh.rotation.x * 0.35;

      orbitTextRing.rotation.y = -scrollCurrent * 2.1 - t * 0.18;
      orbitTextRing.rotation.x = 0.24 + scrollCurrent * 0.45;
      orbitTextRing.rotation.z = -0.14 + Math.sin(t * 0.4) * 0.04;

      particles.rotation.y = t * 0.025 + scrollCurrent * 0.5 + mouseX * 0.05;
      particles.position.y = -scrollCurrent * 1.2;

      // Smooth camera perspective shift on scroll
      camera.position.z = 8.2 - scrollCurrent * 2.2;
      camera.position.y = 0.9 - scrollCurrent * 1.5 - mouseY * 0.2;
      camera.position.x = mouseX * 0.3;
      camera.lookAt(0, -scrollCurrent * 0.6, 0);

      renderer.render(scene, camera);

      if (!prefersReduced && document.visibilityState === 'visible') {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    const handleResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateScrollTarget();
      if (prefersReduced) {
        renderer.render(scene, camera);
      }
    };

    window.addEventListener('resize', handleResize);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !prefersReduced && !frameId) {
        frameId = window.requestAnimationFrame(renderFrame);
      } else if (document.visibilityState !== 'visible' && frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      planeGeo.dispose();
      planeMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      sphereBrandTexture.dispose();
      sphereBrandGeo.dispose();
      sphereBrandMat.dispose();
      orbitTextTexture.dispose();
      orbitTextGeo.dispose();
      orbitTextMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [prefersReduced]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    />
  );
}
