"use client";

import React, { useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface SceneContentProps {
  reducedMotion: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

function CharacterAndEnvironment({
  reducedMotion,
  scrollContainerRef,
}: SceneContentProps) {
  const { camera } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const characterRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const plantRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  // GSAP cinematic character animations
  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      if (characterRef.current) {
        gsap.to(characterRef.current.position, {
          y: "+=0.05",
          duration: 2.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (headRef.current) {
        gsap.to(headRef.current.rotation, {
          x: 0.14,
          z: 0.04,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (rightArmRef.current) {
        gsap.to(rightArmRef.current.rotation, {
          x: -0.22,
          z: 0.12,
          duration: 1.4,
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
        });
      }

      if (plantRef.current) {
        gsap.to(plantRef.current.rotation, {
          z: 0.05,
          duration: 3.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (auraRef.current) {
        gsap.to(auraRef.current.scale, {
          x: 1.06,
          y: 1.06,
          duration: 4.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    });

    return () => ctx.revert();
  }, [reducedMotion]);

  // GSAP ScrollTrigger camera & storytelling choreography
  useEffect(() => {
    const triggerEl = scrollContainerRef.current;
    if (!triggerEl || reducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: triggerEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2,
        },
      });

      // Chapter 1 -> Chapter 2: Dolly in and pan toward character & journal
      tl.to(camera.position, {
        x: 0.9,
        y: 0.85,
        z: 4.1,
        ease: "power2.inOut",
        duration: 1,
      });

      if (rootGroupRef.current) {
        tl.to(
          rootGroupRef.current.rotation,
          {
            y: -0.32,
            ease: "power2.inOut",
            duration: 1,
          },
          "<"
        );
      }

      // Chapter 2 -> Chapter 3: Side-angle intimate framing
      tl.to(camera.position, {
        x: -1.1,
        y: 0.55,
        z: 4.8,
        ease: "power2.inOut",
        duration: 1,
      });

      if (rootGroupRef.current) {
        tl.to(
          rootGroupRef.current.rotation,
          {
            y: 0.28,
            ease: "power2.inOut",
            duration: 1,
          },
          "<"
        );
      }
    });

    return () => ctx.revert();
  }, [camera, reducedMotion, scrollContainerRef]);

  return (
    <>
      <color attach="background" args={["#2E2B1A"]} />
      <fog attach="fog" args={["#2E2B1A", 7, 16]} />

      <ambientLight intensity={0.65} color="#F0E5DB" />
      <directionalLight
        position={[3.5, 5, 4]}
        intensity={1.6}
        color="#FFE2BA"
        castShadow
      />
      <pointLight position={[-2.5, 2, 2.5]} intensity={1.1} color="#7DA0C4" />
      <pointLight position={[1.2, 0.8, 1.5]} intensity={1.4} color="#F7C97E" />

      <Environment preset="night" />

      {!reducedMotion ? (
        <Sparkles
          count={45}
          scale={[9, 5, 5]}
          size={2.2}
          speed={0.25}
          opacity={0.45}
          color="#F7D7A3"
        />
      ) : null}

      <group ref={rootGroupRef} position={[1.25, -0.55, 0]}>
        {/* Warm editorial halo behind character (inspired by reference image) */}
        <mesh ref={auraRef} position={[-0.1, 0.9, -1.2]}>
          <circleGeometry args={[2.1, 48]} />
          <meshBasicMaterial color="#F2C8A0" transparent opacity={0.14} />
        </mesh>

        {/* Minimalist Architectural Bench / Ledge */}
        <mesh position={[0, -0.08, 0]} receiveShadow>
          <boxGeometry args={[5.4, 0.16, 1.1]} />
          <meshStandardMaterial color="#E8E2D7" roughness={0.65} />
        </mesh>

        {/* Potted Plant (left of character, terracotta pot + teal leaves) */}
        <group ref={plantRef} position={[-1.45, 0, 0.05]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.16, 0.36, 24]} />
            <meshStandardMaterial color="#D68C7D" roughness={0.7} />
          </mesh>
          {/* Leaves */}
          <mesh position={[-0.14, 0.62, 0]} rotation={[0, 0, 0.42]}>
            <capsuleGeometry args={[0.1, 0.36, 6, 12]} />
            <meshStandardMaterial color="#2C6E75" roughness={0.5} />
          </mesh>
          <mesh position={[0.02, 0.72, 0.05]} rotation={[0.1, 0, -0.06]}>
            <capsuleGeometry args={[0.11, 0.44, 6, 12]} />
            <meshStandardMaterial color="#1F4E54" roughness={0.5} />
          </mesh>
          <mesh position={[0.16, 0.6, -0.04]} rotation={[0, 0, -0.45]}>
            <capsuleGeometry args={[0.09, 0.34, 6, 12]} />
            <meshStandardMaterial color="#38838B" roughness={0.5} />
          </mesh>
        </group>

        {/* Sculpted 3D Character (inspired by reference: Black woman with flowing dark hair, blue top, mustard trousers, white sneakers) */}
        <Float
          speed={reducedMotion ? 0 : 1.2}
          rotationIntensity={0}
          floatIntensity={reducedMotion ? 0 : 0.08}
        >
          <group ref={characterRef} position={[0.15, 0.02, 0]}>
            {/* Flowing dark hair cascade behind back */}
            <mesh position={[-0.36, 0.85, -0.22]} rotation={[0.1, 0, 0.24]}>
              <capsuleGeometry args={[0.24, 1.1, 8, 16]} />
              <meshStandardMaterial color="#171210" roughness={0.85} />
            </mesh>

            {/* Head & Twin Hair Buns */}
            <group ref={headRef} position={[-0.08, 1.54, 0.02]}>
              <mesh castShadow>
                <sphereGeometry args={[0.23, 28, 28]} />
                <meshStandardMaterial color="#7A462C" roughness={0.6} />
              </mesh>
              <mesh position={[-0.14, 0.2, -0.05]}>
                <sphereGeometry args={[0.12, 20, 20]} />
                <meshStandardMaterial color="#171210" roughness={0.9} />
              </mesh>
              <mesh position={[0.08, 0.21, -0.06]}>
                <sphereGeometry args={[0.11, 20, 20]} />
                <meshStandardMaterial color="#171210" roughness={0.9} />
              </mesh>
            </group>

            {/* Neck */}
            <mesh position={[-0.06, 1.3, 0]}>
              <cylinderGeometry args={[0.07, 0.08, 0.18, 16]} />
              <meshStandardMaterial color="#7A462C" roughness={0.6} />
            </mesh>

            {/* Royal Blue Top / Torso */}
            <mesh position={[-0.05, 0.96, 0]} rotation={[0.08, 0, 0.12]} castShadow>
              <capsuleGeometry args={[0.22, 0.42, 8, 16]} />
              <meshStandardMaterial color="#3D63A8" roughness={0.65} />
            </mesh>

            {/* Mustard Wide-Leg Trousers (Seated Hip & Legs) */}
            <mesh position={[0.02, 0.34, 0.04]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.24, 0.34, 8, 16]} />
              <meshStandardMaterial color="#E4B44C" roughness={0.7} />
            </mesh>
            {/* Raised Right Leg */}
            <mesh position={[0.42, 0.56, 0.2]} rotation={[0.15, 0, -0.65]}>
              <capsuleGeometry args={[0.17, 0.56, 8, 16]} />
              <meshStandardMaterial color="#E4B44C" roughness={0.7} />
            </mesh>
            <mesh position={[0.85, 0.28, 0.26]} rotation={[0, 0, -0.35]}>
              <capsuleGeometry args={[0.16, 0.55, 8, 16]} />
              <meshStandardMaterial color="#E4B44C" roughness={0.7} />
            </mesh>
            {/* Hanging Left Leg */}
            <mesh position={[0.32, -0.25, -0.06]} rotation={[0, 0, -0.15]}>
              <capsuleGeometry args={[0.17, 0.68, 8, 16]} />
              <meshStandardMaterial color="#E4B44C" roughness={0.7} />
            </mesh>

            {/* White Sneakers */}
            <mesh position={[1.15, 0.04, 0.28]} rotation={[0, 0.1, 0]}>
              <boxGeometry args={[0.34, 0.14, 0.18]} />
              <meshStandardMaterial color="#F0E5DB" roughness={0.4} />
            </mesh>
            <mesh position={[0.46, -0.68, -0.06]}>
              <boxGeometry args={[0.34, 0.14, 0.18]} />
              <meshStandardMaterial color="#F0E5DB" roughness={0.4} />
            </mesh>

            {/* Left Arm */}
            <mesh position={[-0.14, 0.88, -0.24]} rotation={[0.45, 0, -0.45]}>
              <capsuleGeometry args={[0.08, 0.42, 6, 12]} />
              <meshStandardMaterial color="#3D63A8" roughness={0.65} />
            </mesh>

            {/* Right Animated Writing Arm */}
            <group ref={rightArmRef} position={[0.06, 1.06, 0.2]}>
              <mesh position={[0.18, -0.22, 0.06]} rotation={[0.25, 0, 0.65]}>
                <capsuleGeometry args={[0.085, 0.44, 6, 12]} />
                <meshStandardMaterial color="#3D63A8" roughness={0.65} />
              </mesh>
              <mesh position={[0.38, -0.4, 0.1]}>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshStandardMaterial color="#7A462C" roughness={0.6} />
              </mesh>
            </group>

            {/* Open Journal / Device on Lap */}
            <group position={[0.52, 0.64, 0.08]} rotation={[0.15, -0.25, -0.12]}>
              <mesh>
                <boxGeometry args={[0.42, 0.03, 0.3]} />
                <meshStandardMaterial color="#F0E5DB" roughness={0.4} />
              </mesh>
              <mesh position={[-0.18, 0.16, 0]} rotation={[0, 0, 0.35]}>
                <boxGeometry args={[0.02, 0.34, 0.3]} />
                <meshStandardMaterial
                  color="#E8EDF2"
                  emissive="#F7D7A3"
                  emissiveIntensity={0.28}
                  roughness={0.3}
                />
              </mesh>
            </group>
          </group>
        </Float>
      </group>
    </>
  );
}

export function Scene3D({
  reducedMotion,
  scrollContainerRef,
}: SceneContentProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 bg-[#2E2B1A]"
    >
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.9, 5.6], fov: 42 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <CharacterAndEnvironment
          reducedMotion={reducedMotion}
          scrollContainerRef={scrollContainerRef}
        />
      </Canvas>
      {/* Legibility gradient scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2E2B1A]/80 via-[#2E2B1A]/45 to-transparent" />
    </div>
  );
}
