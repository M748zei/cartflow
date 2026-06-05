"use client";

import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere, Torus } from "@react-three/drei";
import type { Mesh } from "three";

function CoreOrb() {
  const ref = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.15;
  });
  return (
    <Float speed={1.8} rotationIntensity={0.4} floatIntensity={1.2}>
      <Sphere ref={ref} args={[1.2, 64, 64]}>
        <MeshDistortMaterial
          color="#7C3AED"
          emissive="#EC4899"
          emissiveIntensity={0.35}
          roughness={0.15}
          metalness={0.8}
          distort={0.45}
          speed={2.5}
        />
      </Sphere>
    </Float>
  );
}

function OrbitRing({
  radius,
  color,
  speed,
  tilt,
}: {
  radius: number;
  color: string;
  speed: number;
  tilt: [number, number, number];
}) {
  const ref = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z += delta * speed;
  });
  return (
    <mesh ref={ref} rotation={tilt}>
      <Torus args={[radius, 0.02, 16, 100]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          transparent
          opacity={0.7}
        />
      </Torus>
    </mesh>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[4, 4, 4]} intensity={1.2} color="#EC4899" />
      <pointLight position={[-4, -2, 2]} intensity={0.8} color="#7C3AED" />
      <spotLight
        position={[0, 5, 0]}
        angle={0.4}
        penumbra={1}
        intensity={0.6}
        color="#F97316"
      />
      <CoreOrb />
      <OrbitRing radius={1.8} color="#EC4899" speed={0.3} tilt={[0.6, 0.2, 0]} />
      <OrbitRing radius={2.2} color="#7C3AED" speed={-0.2} tilt={[-0.4, 0.5, 0.3]} />
      <OrbitRing radius={2.6} color="#F97316" speed={0.15} tilt={[0.2, -0.3, 0.5]} />
    </>
  );
}

export function Hero3D() {
  return (
    <div className="relative h-[420px] w-full lg:h-[520px]">
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-brand-purple/20 via-transparent to-brand-pink/20 blur-3xl" />
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 45 }}
        dpr={[1, 2]}
        className="rounded-3xl"
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}
