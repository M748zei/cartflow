"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  MeshDistortMaterial,
  QuadraticBezierLine,
  Sphere,
  Torus,
} from "@react-three/drei";
import * as THREE from "three";
import type { Group, Mesh } from "three";

const PURPLE = "#7C3AED";
const PINK = "#EC4899";
const ORANGE = "#F97316";
const EMERALD = "#10b981";

type Vec3 = [number, number, number];

const SELLERS: Vec3[] = [
  [-2.35, 0.95, 0.25],
  [-2.55, 0.05, -0.45],
  [-2.1, -0.85, 0.15],
  [-1.75, 0.35, -0.55],
];

const BUYERS: Vec3[] = [
  [2.35, 0.75, -0.2],
  [2.5, -0.15, 0.45],
  [2.05, -0.95, -0.25],
  [1.8, 0.45, 0.35],
];

const HUB: Vec3 = [0, 0, 0];

function controlPoint(from: Vec3, to: Vec3, bend = 0.55): Vec3 {
  const mid: Vec3 = [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2 + bend,
    (from[2] + to[2]) / 2,
  ];
  return mid;
}

function FlowParticle({
  start,
  end,
  ctrl,
  speed,
  phase,
  color,
  size = 0.05,
}: {
  start: Vec3;
  end: Vec3;
  ctrl: Vec3;
  speed: number;
  phase: number;
  color: string;
  size?: number;
}) {
  const ref = useRef<Mesh>(null);
  const curve = useMemo(
    () =>
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(...start),
        new THREE.Vector3(...ctrl),
        new THREE.Vector3(...end)
      ),
    [start, end, ctrl]
  );

  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * speed + phase) % 1;
    ref.current.position.copy(curve.getPoint(t));
    const scale = 0.6 + Math.sin(t * Math.PI) * 0.5;
    ref.current.scale.setScalar(scale);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[size, 12, 12]} />
      <meshBasicMaterial color={color} transparent opacity={0.95} />
    </mesh>
  );
}

function FlowArc({
  start,
  end,
  color,
  opacity = 0.45,
}: {
  start: Vec3;
  end: Vec3;
  color: string;
  opacity?: number;
}) {
  const ctrl = controlPoint(start, end);
  return (
    <QuadraticBezierLine
      start={start}
      end={end}
      mid={ctrl}
      color={color}
      lineWidth={1.2}
      transparent
      opacity={opacity}
      depthWrite={false}
    />
  );
}

function ActorNode({
  position,
  color,
  emissive,
  scale = 0.14,
  ring = false,
}: {
  position: Vec3;
  color: string;
  emissive: string;
  scale?: number;
  ring?: boolean;
}) {
  const ref = useRef<Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.08;
    ref.current.scale.setScalar(scale * pulse);
  });

  return (
    <group position={position}>
      {ring && (
        <Torus args={[scale * 2.2, 0.008, 8, 48]} rotation={[Math.PI / 2, 0, 0]}>
          <meshBasicMaterial color={color} transparent opacity={0.35} />
        </Torus>
      )}
      <Sphere ref={ref} args={[1, 24, 24]} scale={scale}>
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={0.55}
          metalness={0.75}
          roughness={0.2}
        />
      </Sphere>
    </group>
  );
}

function MarketingHub() {
  const group = useRef<Group>(null);

  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = state.clock.elapsedTime * 0.12;
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.2) * 0.06;
  });

  return (
    <group ref={group}>
      <Torus args={[0.55, 0.018, 16, 80]} rotation={[Math.PI / 3, 0.4, 0]}>
        <meshBasicMaterial color={PINK} transparent opacity={0.5} />
      </Torus>
      <Torus args={[0.72, 0.012, 16, 80]} rotation={[-0.5, 0.8, 0.3]}>
        <meshBasicMaterial color={PURPLE} transparent opacity={0.35} />
      </Torus>
      <Sphere args={[0.42, 48, 48]}>
        <MeshDistortMaterial
          color={PURPLE}
          emissive={PINK}
          emissiveIntensity={0.4}
          roughness={0.1}
          metalness={0.85}
          distort={0.28}
          speed={2.2}
        />
      </Sphere>
      <Sphere args={[0.52, 32, 32]}>
        <meshBasicMaterial
          color={PINK}
          transparent
          opacity={0.06}
          depthWrite={false}
        />
      </Sphere>
    </group>
  );
}

function FlowNetwork() {
  const arcs = useMemo(() => {
    const list: { start: Vec3; end: Vec3; color: string }[] = [];
    for (const s of SELLERS) {
      list.push({ start: s, end: HUB, color: PURPLE });
    }
    for (const b of BUYERS) {
      list.push({ start: HUB, end: b, color: ORANGE });
    }
    for (let i = 0; i < SELLERS.length; i++) {
      list.push({
        start: SELLERS[i],
        end: BUYERS[(i + 1) % BUYERS.length],
        color: PINK,
      });
    }
    return list;
  }, []);

  const particles = useMemo(() => {
    const list: {
      start: Vec3;
      end: Vec3;
      ctrl: Vec3;
      color: string;
      speed: number;
      phase: number;
    }[] = [];
    SELLERS.forEach((s, i) => {
      list.push({
        start: s,
        end: HUB,
        ctrl: controlPoint(s, HUB, 0.4),
        color: PURPLE,
        speed: 0.35 + i * 0.04,
        phase: i * 0.2,
      });
    });
    BUYERS.forEach((b, i) => {
      list.push({
        start: HUB,
        end: b,
        ctrl: controlPoint(HUB, b, 0.35),
        color: ORANGE,
        speed: 0.4 + i * 0.03,
        phase: 0.15 + i * 0.18,
      });
    });
    return list;
  }, []);

  return (
    <Float speed={1.2} rotationIntensity={0.12} floatIntensity={0.45}>
      <group>
        {SELLERS.map((pos, i) => (
          <ActorNode
            key={`seller-${i}`}
            position={pos}
            color={PURPLE}
            emissive={PURPLE}
            scale={0.11 + (i % 2) * 0.02}
            ring
          />
        ))}

        <MarketingHub />

        {BUYERS.map((pos, i) => (
          <ActorNode
            key={`buyer-${i}`}
            position={pos}
            color={ORANGE}
            emissive={PINK}
            scale={0.1 + (i % 2) * 0.025}
            ring={i % 2 === 0}
          />
        ))}

        {arcs.map((arc, i) => (
          <FlowArc
            key={`arc-${i}`}
            start={arc.start}
            end={arc.end}
            color={arc.color}
            opacity={arc.color === PINK ? 0.18 : 0.42}
          />
        ))}

        {particles.map((p, i) => (
          <FlowParticle key={`p-${i}`} {...p} />
        ))}

        {/* Micro-conversions — petits éclats verts sur les flux sortants */}
        {BUYERS.slice(0, 2).map((b, i) => (
          <FlowParticle
            key={`sale-${i}`}
            start={b}
            end={[b[0] + 0.3, b[1] - 0.5, b[2]]}
            ctrl={[b[0], b[1] - 0.2, b[2] + 0.2]}
            color={EMERALD}
            speed={0.5}
            phase={i * 0.4}
            size={0.035}
          />
        ))}
      </group>
    </Float>
  );
}

function Scene() {
  const rig = useRef<Group>(null);

  useFrame((state) => {
    if (!rig.current) return;
    rig.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.15) * 0.18;
    rig.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.05;
  });

  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[4, 3, 4]} intensity={1.2} color={PINK} />
      <pointLight position={[-4, 1, 3]} intensity={0.85} color={PURPLE} />
      <pointLight position={[0, -2, 2]} intensity={0.5} color={ORANGE} />
      <group ref={rig}>
        <FlowNetwork />
      </group>
    </>
  );
}

export function HeroFlow3D() {
  return (
    <div className="hero-flow-stage relative h-[min(68vh,520px)] w-full min-h-[300px]">
      {/* Halos intégrés à la page — pas de boîte visible */}
      <div
        className="pointer-events-none absolute left-1/4 top-1/2 h-[280px] w-[280px] -translate-y-1/2 rounded-full bg-brand-purple/20 blur-[100px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute right-1/4 top-1/2 h-[240px] w-[240px] -translate-y-1/2 rounded-full bg-brand-orange/15 blur-[90px]"
        aria-hidden
      />

      <Canvas
        camera={{ position: [0, 0.15, 5.8], fov: 40 }}
        dpr={[1, 1.5]}
        className="!absolute inset-0"
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>

      {/* Fade bas — fusion avec le fond abyss */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-abyss to-transparent"
        aria-hidden
      />

      {/* Labels marketing — symbiose HTML / 3D */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 flex items-end justify-between px-6 sm:px-10">
        <div className="text-left">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-brand-purple">
            Vendeurs
          </p>
          <p className="mt-0.5 text-xs text-gray-500">Chariow · Catalogue</p>
        </div>
        <div className="hidden text-center sm:block">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-brand-pink">
            Flux marketing IA
          </p>
          <p className="mt-0.5 text-xs text-gray-500">Campagnes · Conversion</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-brand-orange">
            Acheteurs
          </p>
          <p className="mt-0.5 text-xs text-gray-500">Audience · Ventes</p>
        </div>
      </div>
    </div>
  );
}

/** Fallback statique — réseau vendeurs / acheteurs */
export function HeroFlowFallback() {
  return (
    <div className="relative mx-auto w-full max-w-2xl px-4">
      <div className="absolute inset-0 rounded-full bg-brand-gradient opacity-[0.12] blur-3xl" />
      <div className="relative flex items-center justify-between gap-4 py-8">
        {/* Vendeurs */}
        <div className="flex flex-col items-center gap-3">
          {[PURPLE, PURPLE, PINK].map((c, i) => (
            <div
              key={i}
              className="h-3 w-3 rounded-full shadow-glow"
              style={{ backgroundColor: c, opacity: 0.7 + i * 0.1 }}
            />
          ))}
          <span className="text-[10px] uppercase tracking-wider text-brand-purple">
            Vendeurs
          </span>
        </div>

        {/* Hub + flux SVG */}
        <div className="relative flex-1">
          <svg
            viewBox="0 0 200 80"
            className="w-full text-white/20"
            aria-hidden
          >
            <path
              d="M10 40 Q60 10, 100 40 T190 40"
              fill="none"
              stroke="url(#flowGrad)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
              className="animate-pulse"
            />
            <path
              d="M10 50 Q60 70, 100 40"
              fill="none"
              stroke="#7C3AED"
              strokeWidth="1"
              opacity="0.4"
            />
            <path
              d="M100 40 Q140 10, 190 30"
              fill="none"
              stroke="#F97316"
              strokeWidth="1"
              opacity="0.4"
            />
            <defs>
              <linearGradient id="flowGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7C3AED" />
                <stop offset="50%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-gradient opacity-80 shadow-glow" />
        </div>

        {/* Acheteurs */}
        <div className="flex flex-col items-center gap-3">
          {[ORANGE, PINK, ORANGE].map((c, i) => (
            <div
              key={i}
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: c, opacity: 0.7 + i * 0.1 }}
            />
          ))}
          <span className="text-[10px] uppercase tracking-wider text-brand-orange">
            Acheteurs
          </span>
        </div>
      </div>
    </div>
  );
}
