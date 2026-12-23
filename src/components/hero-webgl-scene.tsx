"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const WAVE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);

    float wave1 = sin(modelPosition.x * 0.52 + uTime * 0.45) * 0.42;
    float wave2 = cos(modelPosition.z * 0.48 + uTime * 0.36) * 0.38;
    float ripple = sin(length(modelPosition.xz - uPointer * 3.5) * 0.9 - uTime * 1.1) * 0.22;

    float elevation = wave1 + wave2 + ripple;
    modelPosition.y += elevation;
    vElevation = elevation;

    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const WAVE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorLow;
  uniform vec3 uColorMid;
  uniform vec3 uColorHigh;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    float mixFactor = smoothstep(-0.85, 0.95, vElevation);
    vec3 col = mix(uColorLow, uColorMid, smoothstep(0.0, 0.55, mixFactor));
    col = mix(col, uColorHigh, smoothstep(0.5, 1.0, mixFactor));

    // Soft radial vignette so edges fade seamlessly into the warm cream hero
    float dist = distance(vUv, vec2(0.5, 0.5));
    float alpha = (1.0 - smoothstep(0.22, 0.52, dist)) * 0.38;

    gl_FragColor = vec4(col, alpha);
  }
`;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aScale;
  attribute float aPhase;
  varying float vAlpha;

  void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    modelPosition.y += sin(uTime * 0.65 + aPhase + modelPosition.x * 0.4) * 0.22;
    modelPosition.x += cos(uTime * 0.5 + aPhase + modelPosition.z * 0.35) * 0.14;

    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;

    gl_PointSize = aScale * uPixelRatio * (48.0 / -viewPosition.z);
    vAlpha = 0.28 + 0.38 * (0.5 + 0.5 * sin(uTime * 1.1 + aPhase));
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vAlpha;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float strength = pow(1.0 - d * 2.0, 2.0);
    vec3 col = mix(uColorA, uColorB, strength);
    gl_FragColor = vec4(col, strength * vAlpha);
  }
`;

export default function HeroWebglScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 2.35, 7.6);
    camera.lookAt(0, -0.35, 0);

    // 1. Subtle sculptural wireframe wave shader plane
    const waveGeo = new THREE.PlaneGeometry(24, 14, 72, 46);
    waveGeo.rotateX(-Math.PI * 0.46);
    const waveMat = new THREE.ShaderMaterial({
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WAVE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      wireframe: true,
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorLow: { value: new THREE.Color("#fed7aa") },
        uColorMid: { value: new THREE.Color("#ea580c") },
        uColorHigh: { value: new THREE.Color("#f59e0b") },
      },
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(0, -1.65, -2.1);
    scene.add(waveMesh);

    // 2. Ambient 3D floating warm-amber particle field (adds depth & parallax)
    const count = 420;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = 1.6 + Math.random() * 8.4;
      const angle = Math.random() * Math.PI * 2;
      positions[i3] = Math.cos(angle) * radius;
      positions[i3 + 1] = (Math.random() - 0.5) * 4.8;
      positions[i3 + 2] = Math.sin(angle) * radius * 0.65 - 1.5;
      scales[i] = 0.65 + Math.random() * 1.45;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uColorA: { value: new THREE.Color("#c2410c") },
        uColorB: { value: new THREE.Color("#f59e0b") },
      },
    });
    const points = new THREE.Points(particleGeo, particleMat);
    scene.add(points);

    // 3. Delicate rotating orbital ring for subtle architectural depth
    const ringGeo = new THREE.TorusGeometry(3.4, 0.018, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: "#ea580c",
      transparent: true,
      opacity: 0.14,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.set(Math.PI * 0.36, Math.PI * 0.12, 0);
    ringMesh.position.set(1.6, 0.25, -2.8);
    scene.add(ringMesh);

    const targetPointer = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    let scrollFactor = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    };

    let lastW = container.clientWidth;
    let lastH = Math.max(1, container.clientHeight);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      if (w === 0 || (w === lastW && h === lastH)) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(() => {
      onResize();
    });
    resizeObserver.observe(container);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      const elapsed = clock.getElapsedTime();

      smoothPointer.lerp(targetPointer, 0.045);

      waveMat.uniforms.uTime.value = elapsed;
      waveMat.uniforms.uPointer.value.copy(smoothPointer);
      particleMat.uniforms.uTime.value = elapsed;

      // Subtle camera parallax + scroll depth drift
      camera.position.x = smoothPointer.x * 0.55;
      camera.position.y = 2.35 + smoothPointer.y * 0.3 - scrollFactor * 0.9;
      camera.position.z = 7.6 + scrollFactor * 1.4;
      camera.lookAt(0, -0.35 - scrollFactor * 0.35, -0.6);

      points.rotation.y = elapsed * 0.032 + smoothPointer.x * 0.08;
      ringMesh.rotation.z = elapsed * 0.08;
      ringMesh.rotation.y = Math.PI * 0.12 + smoothPointer.x * 0.12;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);

      waveGeo.dispose();
      waveMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 w-screen overflow-hidden"
    />
  );
}
