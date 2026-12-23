"use client";

import React, { useRef, useState, useEffect, useMemo, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { easing } from "maath";

export type ViewTarget = "overview" | "projects" | "experience" | "about" | "contact" | "homelab" | "music";

interface SceneProps {
  currentView: ViewTarget;
  onSelectView: (view: ViewTarget) => void;
}

const CAMERA_POSITIONS: Record<ViewTarget, { pos: [number, number, number]; lookAt: [number, number, number] }> = {
  overview: { pos: [-4.8, 4.2, 6.2], lookAt: [0.3, 1.1, -0.45] },
  projects: { pos: [-0.45, 1.4, 1.35], lookAt: [-0.45, 1.32, 0.1] },
  about: { pos: [0.25, 1.62, 1.45], lookAt: [0.28, 1.35, -0.15] },
  experience: { pos: [1.5, 1.95, 1.35], lookAt: [1.5, 1.82, -0.6] },
  homelab: { pos: [1.8, 1.45, 0.9], lookAt: [1.8, 1.1, -0.3] },
  music: { pos: [0.75, 1.45, 0.65], lookAt: [0.75, 1.15, -0.95] },
  contact: { pos: [0.2, 1.28, 1.15], lookAt: [0.2, 0.95, 0.35] },
};

function CameraRig({ view }: { view: ViewTarget }) {
  const target = CAMERA_POSITIONS[view];
  const lookAtVec = useRef(new THREE.Vector3(...target.lookAt));

  useFrame((state, delta) => {
    if (view !== "overview") {
      easing.damp3(state.camera.position, target.pos, 0.35, delta);
      easing.damp3(lookAtVec.current, target.lookAt, 0.35, delta);
      state.camera.lookAt(lookAtVec.current);
    }
  });

  return null;
}

function DiamondMarker({
  position,
  color = "#10b981",
  onClick,
}: {
  position: [number, number, number];
  color?: string;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 1.6;
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <octahedronGeometry args={[0.06, 0]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function RealKeyboard({ position }: { position: [number, number, number] }) {
  const { scene } = useGLTF("/models/keyboard.glb");

  const { clonedScene, finalScale } = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.roughness = 0.35;
          mat.metalness = 0.15;
          mesh.material = mat;
        }
      }
    });

    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Center horizontally and put bottom at Y = 0
    clone.position.set(-center.x, -box.min.y, -center.z);

    // Scaled to 0.52 to fit the black desk pad width
    const maxDim = Math.max(size.x, size.z);
    const s = maxDim > 0 ? 1.80 / maxDim : 1;

    return { clonedScene: clone, finalScale: s };
  }, [scene]);

  // Rotated Math.PI (180 deg) so the spacebar faces the robot
  return (
    <group position={position} rotation={[0, Math.PI, 0]} scale={finalScale}>
      <primitive object={clonedScene} />
    </group>
  );
}

// Typing Robot sitting in the chair facing the desk with cursor-tracking head & eyes
function DeskRobot({ position, onClick }: { position: [number, number, number]; onClick: () => void }) {
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const { x, y } = state.pointer; // Mouse coords (-1 to +1)

    // 1. Smooth Head Cursor Tracking
    if (headRef.current) {
      const idleY = 0.52 + Math.sin(t * 2.2) * 0.005;
      easing.damp(headRef.current.position, "y", idleY, 0.2, delta);

      // Positive X: cursor right -> head turns right
      const targetRotY = THREE.MathUtils.clamp(x * 0.45, -0.65, 0.65);
      
      // Negative Y: cursor up -> head tilts up
      const targetRotX = THREE.MathUtils.clamp(-y * 0.30, -0.35, 0.35);

      easing.damp(headRef.current.rotation, "y", targetRotY, 0.15, delta);
      easing.damp(headRef.current.rotation, "x", targetRotX, 0.15, delta);
    }

    // 2. Eyes darting directly with the cursor
    if (leftEyeRef.current && rightEyeRef.current) {
      const eyeShiftX = THREE.MathUtils.clamp(x * 0.015, -0.012, 0.012);
      const eyeShiftY = THREE.MathUtils.clamp(y * 0.015, -0.012, 0.012);

      leftEyeRef.current.position.x = -0.06 + eyeShiftX;
      leftEyeRef.current.position.y = 0.02 + eyeShiftY;

      rightEyeRef.current.position.x = 0.06 + eyeShiftX;
      rightEyeRef.current.position.y = 0.02 + eyeShiftY;
    }

    // 3. Fast realistic mechanical key-tapping motion right above the keycaps
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -0.42 + Math.sin(t * 14) * 0.045;
      rightArmRef.current.rotation.x = -0.42 + Math.cos(t * 14) * 0.045;
    }
  });

  return (
    <group
      position={position}
      rotation={[0, 0, 0]}
      scale={2.20}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Torso */}
      <mesh position={[0, 0.20, 0]}>
        <boxGeometry args={[0.3, 0.44, 0.22]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.22, 0.115]}>
        <boxGeometry args={[0.2, 0.18, 0.01]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.22, 0.122]}>
        <boxGeometry args={[0.12, 0.02, 0.005]} />
        <meshBasicMaterial color="#34d399" />
      </mesh>

      {/* Shoulder Gears */}
      <mesh position={[-0.17, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.17, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Left Arm reaching forward directly onto the keycaps */}
      <group ref={leftArmRef} position={[-0.19, 0.32, 0]}>
        <mesh position={[0, -0.09, 0.11]} rotation={[-0.50, 0, 0.10]}>
          <boxGeometry args={[0.05, 0.24, 0.05]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0.03, -0.19, 0.29]} rotation={[-1.02, 0, -0.05]}>
          <boxGeometry args={[0.06, 0.22, 0.04]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      </group>

      {/* Right Arm reaching forward directly onto the keycaps */}
      <group ref={rightArmRef} position={[0.19, 0.32, 0]}>
        <mesh position={[0, -0.09, 0.11]} rotation={[-0.50, 0, -0.10]}>
          <boxGeometry args={[0.05, 0.24, 0.05]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[-0.03, -0.19, 0.29]} rotation={[-1.02, 0, 0.05]}>
          <boxGeometry args={[0.06, 0.22, 0.04]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      </group>

      {/* Head with dynamic cursor-tracking */}
      <group ref={headRef} position={[0, 0.52, 0]} scale={1.15}>
        <mesh>
          <boxGeometry args={[0.34, 0.26, 0.26]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} metalness={0.1} />
        </mesh>
        {/* Screen Face */}
        <mesh position={[0, 0, 0.132]}>
          <planeGeometry args={[0.26, 0.18]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        
        {/* Left Glowing Eye (Ref-tracked) */}
        <mesh ref={leftEyeRef} position={[-0.06, 0.02, 0.135]}>
          <planeGeometry args={[0.04, 0.045]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
        
        {/* Right Glowing Eye (Ref-tracked) */}
        <mesh ref={rightEyeRef} position={[0.06, 0.02, 0.135]}>
          <planeGeometry args={[0.04, 0.045]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
        
        {/* Smile */}
        <mesh position={[0, -0.04, 0.135]}>
          <planeGeometry args={[0.07, 0.015]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>

        {/* Ear Boltes */}
        <mesh position={[-0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.03, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.03, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>

        {/* Antennae */}
        <mesh position={[-0.08, 0.18, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.1]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.08, 0.18, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.1]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[-0.08, 0.24, 0]}>
          <sphereGeometry args={[0.02]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
        <mesh position={[0.08, 0.24, 0]}>
          <sphereGeometry args={[0.02]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
      </group>
    </group>
  );
}


function RealMouse({ 
  position, 
  rotation = [0, Math.PI - 0.22, 0] 
}: { 
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const { scene } = useGLTF("/models/mouse.glb");

  const { clonedScene, finalScale } = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.roughness = 0.4;
          mat.metalness = 0.1;
          mesh.material = mat;
        }
      }
    });

    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Center pivot and put bottom on surface
    clone.position.set(-center.x, -box.min.y, -center.z);

    const maxDim = Math.max(size.x, size.y, size.z);
    const s = maxDim > 0 ? 0.55 / maxDim : 1;

    return { clonedScene: clone, finalScale: s };
  }, [scene]);

  return (
    <group position={position} rotation={rotation} scale={finalScale}>
      <primitive object={clonedScene} />
    </group>
  );
}


function DrivingCar({
  zLane,
  speed,
  direction,
  color,
  initialX,
}: {
  zLane: number;
  speed: number;
  direction: 1 | -1;
  color: string;
  initialX: number;
}) {
  const carRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!carRef.current) return;
    carRef.current.position.x += direction * speed * delta;
    if (direction === 1 && carRef.current.position.x > 4.5) carRef.current.position.x = -4.5;
    if (direction === -1 && carRef.current.position.x < -4.5) carRef.current.position.x = 4.5;
  });

  return (
    <group ref={carRef} position={[initialX, 0.88, zLane]} rotation={[0, direction === 1 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.42, 0.1, 0.2]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[-0.02, 0.14, 0]}>
        <boxGeometry args={[0.22, 0.08, 0.17]} />
        <meshBasicMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.215, 0.07, 0.06]}>
        <boxGeometry args={[0.01, 0.03, 0.04]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh position={[0.215, 0.07, -0.06]}>
        <boxGeometry args={[0.01, 0.03, 0.04]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh position={[-0.215, 0.07, 0.06]}>
        <boxGeometry args={[0.01, 0.03, 0.04]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      <mesh position={[-0.215, 0.07, -0.06]}>
        <boxGeometry args={[0.01, 0.03, 0.04]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
    </group>
  );
}

function WindowExterior({ zPos }: { zPos: number }) {
  const streetLamp = useGLTF("/models/street-lamp.glb");

  const buildings = [
    { x: -2.0, w: 0.9, h: 3.4, d: 0.7, z: -1.8, color: "#4e3954" },
    { x: -1.0, w: 0.95, h: 4.0, d: 0.8, z: -2.0, color: "#3d2f4a" },
    { x: 0.0, w: 1.1, h: 3.6, d: 0.7, z: -1.8, color: "#68485b" },
    { x: 1.1, w: 1.0, h: 4.2, d: 0.8, z: -2.1, color: "#43344f" },
    { x: -1.5, w: 0.75, h: 2.3, d: 0.6, z: -1.0, color: "#755261" },
    { x: -0.4, w: 0.85, h: 2.5, d: 0.6, z: -1.1, color: "#5d4358" },
    { x: 0.65, w: 0.85, h: 2.6, d: 0.6, z: -1.0, color: "#6e4e5e" },
  ];

  return (
    <group position={[-0.2, 0, zPos]}>
      <mesh position={[0, 2.5, -3.2]}>
        <planeGeometry args={[10, 6]} />
        <meshBasicMaterial color="#4a2e4b" />
      </mesh>
      <mesh position={[0, 1.5, -3.1]}>
        <planeGeometry args={[10, 2.8]} />
        <meshBasicMaterial color="#e07a5f" />
      </mesh>

      <mesh position={[0, 0.82, -0.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 1.2]} />
        <meshBasicMaterial color="#1f1e28" />
      </mesh>
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((lx) => (
        <mesh key={lx} position={[lx * 0.7, 0.825, -0.45]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.32, 0.035]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ))}

      <DrivingCar zLane={-0.25} speed={1.2} direction={1} color="#38bdf8" initialX={-2.5} />
      <DrivingCar zLane={-0.25} speed={1.2} direction={1} color="#f472b6" initialX={1.2} />
      <DrivingCar zLane={-0.65} speed={1.5} direction={-1} color="#fbbf24" initialX={2.0} />
      <DrivingCar zLane={-0.65} speed={1.5} direction={-1} color="#34d399" initialX={-1.8} />

      <primitive object={streetLamp.scene} position={[-1.0, 0.82, -0.15]} scale={0.75} />

      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0.82 + b.h / 2, b.z]}>
          <mesh>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshBasicMaterial color={b.color} />
          </mesh>
          {[0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0].map(
            (wy, row) =>
              wy < b.h - 0.25 &&
              [-0.26, 0, 0.26].map((wx, col) => (
                <mesh key={`${row}-${col}`} position={[wx * b.w, wy - b.h / 2 + 0.2, b.d / 2 + 0.01]}>
                  <planeGeometry args={[b.w * 0.16, 0.09]} />
                  <meshBasicMaterial color={(row + col + i) % 3 === 0 ? "#2e2438" : "#fcd34d"} />
                </mesh>
              ))
          )}
        </group>
      ))}

      {[
        { x: -0.35, z: -0.18, scale: 1.05 },
        { x: 0.9, z: -0.22, scale: 0.9 },
      ].map((p, idx) => (
        <group key={idx} position={[p.x, 0.82, p.z]} scale={p.scale}>
          <mesh position={[0, 0.65, 0]} rotation={[0, 0, 0.06]}>
            <cylinderGeometry args={[0.03, 0.055, 1.4]} />
            <meshBasicMaterial color="#2c3e2e" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.26, 1.32, Math.sin(a) * 0.26]} rotation={[0.45, a, 0.4]}>
              <boxGeometry args={[0.55, 0.02, 0.11]} />
              <meshBasicMaterial color="#3d613b" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function PegboardBadges({ box }: { box: THREE.Box3 }) {
  if (box.isEmpty()) return null;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  const badges = [
    { xOffset: -0.42, color: "#ef4444" },
    { xOffset: -0.21, color: "#14b8a6" },
    { xOffset: 0.0, color: "#0f172a" },
    { xOffset: 0.21, color: "#3b82f6" },
    { xOffset: 0.42, color: "#10b981" },
  ];

  return (
    <group position={[center.x, center.y, center.z]}>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[size.x + 0.08, size.y + 0.08]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.22} />
      </mesh>

      {badges.map((b, i) => (
        <group key={i} position={[b.xOffset, 0.02, 0.03]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.02, 0.22, 0.005]} />
            <meshBasicMaterial color={b.color} />
          </mesh>
          <mesh position={[0, -0.1, 0.004]}>
            <boxGeometry args={[0.13, 0.17, 0.01]} />
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0, -0.04, 0.011]}>
            <planeGeometry args={[0.13, 0.04]} />
            <meshBasicMaterial color={b.color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ChevronFloorOverlay({ yPos }: { yPos: number }) {
  const woodTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
    ctx.lineWidth = 2.5;
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 32, y + 32);
        ctx.lineTo(x + 64, y);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
  }, []);

  return (
    <mesh position={[0, yPos + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[7, 7]} />
      <meshBasicMaterial map={woodTex} transparent opacity={0.45} depthWrite={false} />
    </mesh>
  );
}

function getColorForAtlasMesh(name: string, origColor?: THREE.Color): THREE.Color {
  if (name.includes("~ground")) return new THREE.Color("#e8c8ad");
  if (name.includes("@front") || name.includes("@right")) return new THREE.Color("#b4bed4");
  if (name.startsWith("projects")) return new THREE.Color("#525e78");
  if (name.startsWith("experience")) return new THREE.Color("#8d99b3");
  if (name.startsWith("homelab")) return new THREE.Color("#94a3b8");
  if (name.startsWith("music")) return new THREE.Color("#94a3b8");

  if (origColor && origColor.getHexString() !== "ffffff") {
    return origColor;
  }
  return new THREE.Color("#d6cfc9");
}

function RealDesk({ 
  position, 
  rotation = [0, 0, 0],
  scale = [1, 1, 1]
}: { 
  position: [number, number, number]; 
  rotation?: [number, number, number];
  scale?: [number, number, number];
}) {
  const { scene } = useGLTF("/models/desk.glb");

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.roughness = 0.5;
          mat.metalness = 0.1;
          mesh.material = mat;
        }
      }
    });

    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());

    // Center pivot horizontally and put base on floor Y = 0
    clone.position.set(-center.x, -box.min.y, -center.z);

    return clone;
  }, [scene]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={clonedScene} />
    </group>
  );
}

function BakedRoom({ onSelectView }: { onSelectView: (view: ViewTarget) => void }) {
  const { scene } = useGLTF("/models/room-lit.glb");
  const gl = useThree((state) => state.gl);
  const [lightmap, setLightmap] = useState<THREE.Texture | null>(null);
  const [anchors, setAnchors] = useState<{
    projects: [number, number, number];
    projectsCenter: [number, number, number];
    projectsMaxZ: number;
    deskSurfaceY: number;
    experienceBox: THREE.Box3;
    experienceTop: [number, number, number];
    homelab: [number, number, number];
    music: [number, number, number];
    beanbagTop: [number, number, number];
    roomMinZ: number;
    roomMaxX: number;
    groundY: number;
    padCenter: [number, number, number];
    deskPos: [number, number, number]; // <-- add this line
  } | null>(null);

  useEffect(() => {
    const loader = new KTX2Loader();
    loader.setTranscoderPath("https://cdn.jsdelivr.net/gh/pmndrs/drei-assets@master/basis/");
    loader.detectSupport(gl);

    loader.load(
      "/bake/lightmap-0.ktx2",
      (texture) => {
        texture.flipY = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        setLightmap(texture);
      },
      undefined,
      (err) => console.error("Error loading lightmap:", err)
    );

    return () => loader.dispose();
  }, [gl]);

  useMemo(() => {
    if (!lightmap) return;

    scene.updateMatrixWorld(true);
    const roomBox = new THREE.Box3().setFromObject(scene);
    const groundBox = new THREE.Box3();
    const boxes = {
      projects: new THREE.Box3(),
      experience: new THREE.Box3(),
      homelab: new THREE.Box3(),
      music: new THREE.Box3(),
      pad: new THREE.Box3(),
      shelf: new THREE.Box3(),
      desk: new THREE.Box3(),
    };
    let beanbagTop: [number, number, number] = [-1.75, 0.42, -0.35];

    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const geom = mesh.geometry;
        const origMat = mesh.material as THREE.MeshStandardMaterial;

        const lower = mesh.name.toLowerCase();

        // Hide the baked black keyboard/pad placeholder from room-lit
        // Hide the baked black placeholder mesh from room-lit
        if (
          lower.includes("keyboard") || 
          lower.includes("keys") ||
          lower.includes("pad") ||
          lower.includes("deskmat") ||
          lower.includes("mouse") ||
          (mesh.name.startsWith("projects") && mesh.name.includes("~"))
        ) {
          // If it's the black pad/keyboard silhouette, make it invisible
          if (origMat?.color?.getHexString() === "000000" || lower.includes("keyboard")) {
            mesh.visible = false;
          }
        }

        if (lower.includes("pad") || lower.includes("mat")) {
          boxes.pad.expandByObject(mesh);
        }

        if (mesh.name.includes("~ground")) groundBox.expandByObject(mesh);
        if (mesh.name.startsWith("projects")) boxes.projects.expandByObject(mesh);
        if (mesh.name.startsWith("experience")) boxes.experience.expandByObject(mesh);
        if (mesh.name.startsWith("homelab")) boxes.homelab.expandByObject(mesh);
        if (mesh.name.startsWith("music")) boxes.music.expandByObject(mesh);

        if (mesh.name.endsWith("__v") || (geom.attributes.color && !mesh.name.endsWith("__a0"))) {
          const isPureWhite = !geom.attributes.color && origMat?.color?.getHexString() === "ffffff";

          if (isPureWhite) {
            const b = new THREE.Box3().setFromObject(mesh);
            const c = b.getCenter(new THREE.Vector3());
            const s = b.getSize(new THREE.Vector3());
            if (c.x < -1.0 && b.max.y < 0.9 && s.x > 0.45) {
              beanbagTop = [c.x, b.max.y - 0.04, c.z];
            }
          }

          mesh.material = new THREE.MeshStandardMaterial({
            vertexColors: !!geom.attributes.color,
            color: isPureWhite ? new THREE.Color("#d8b4fe") : origMat?.color || new THREE.Color("#e2e8f0"),
            map: origMat?.map || null,
            roughness: 0.75,
            metalness: 0.1,
          });
          mesh.material.needsUpdate = true;
        } else {
          const lightmapUV = geom.attributes.uv1 || geom.attributes.uv2;
          if (lightmapUV) {
            geom.attributes.uv = lightmapUV;
          }

          const tintColor = getColorForAtlasMesh(mesh.name, origMat?.color);
          mesh.material = new THREE.MeshBasicMaterial({
            map: lightmap,
            color: tintColor,
          });
          mesh.material.needsUpdate = true;
        }
      }
    });

    const getTopCenter = (box: THREE.Box3, yOffset = 0.22): [number, number, number] => {
      if (box.isEmpty()) return [0, 1.5, 0];
      const c = box.getCenter(new THREE.Vector3());
      return [c.x, box.max.y + yOffset, c.z];
    };

    const projCenter = boxes.projects.getCenter(new THREE.Vector3());
    const groundY = groundBox.isEmpty() ? 0 : groundBox.max.y;
    const deskSurfaceY = boxes.projects.isEmpty() ? groundY + 0.95 : boxes.projects.min.y;

    // Exact placement: kept identical to your working keyboard position
    const computedPadCenter: [number, number, number] = [
      projCenter.x - 0., 
      deskSurfaceY + 0.055, 
      projCenter.z - 1.06
    ];

    // Compute the exact floor position for desk.glb
    const deskBox = boxes.desk.isEmpty() ? boxes.projects : boxes.desk;
    const deskCenter = deskBox.getCenter(new THREE.Vector3());
    const deskPos: [number, number, number] = [deskCenter.x, groundY, deskCenter.z];

    setAnchors({
      projects: getTopCenter(boxes.projects, 0.18),
      projectsCenter: [projCenter.x, projCenter.y, projCenter.z],
      projectsMaxZ: boxes.projects.max.z,
      deskSurfaceY,
      experienceBox: boxes.experience,
      experienceTop: getTopCenter(boxes.experience, 0.2),
      homelab: getTopCenter(boxes.homelab, 0.22),
      music: getTopCenter(boxes.music, 0.22),
      beanbagTop,
      roomMinZ: roomBox.min.z,
      roomMaxX: roomBox.max.x,
      groundY,
      padCenter: computedPadCenter,
      deskPos, // <-- Added desk position
    });
  }, [scene, lightmap]);

  return (
    <group>
      {anchors && <WindowExterior zPos={anchors.roomMinZ - 0.35} />}

      <primitive object={scene} />

      {anchors && (
        <>
          <ChevronFloorOverlay yPos={anchors.groundY} />

          <Text
            position={[anchors.projectsCenter[0] - 0.04, anchors.projectsCenter[1] + 0.05, anchors.projectsMaxZ + 0.025]}
            rotation={[0, -0.25, 0]}
            fontSize={0.085}
            letterSpacing={0.18}
            color="#34d399"
            anchorX="center"
            anchorY="middle"
          >
            PROJECTS
          </Text>

          <PegboardBadges box={anchors.experienceBox} />
          {/* Drawer pedestal (desk.glb) rotated so drawers face inward/forward, tucked under the left side of the desk */}
          <RealDesk
            position={[
              anchors.projectsCenter[0] - 0.20,
              anchors.groundY,
              anchors.projectsCenter[2] - 0.60,
            ]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[3.30, 2.14, 3.65]}
          />
          {/* Real keyboard placed automatically on computed pad center */}
          <RealKeyboard position={anchors.padCenter} />

          {/* Real mouse lowered flush to the desk pad surface to cover the pink base */}
          <RealMouse
            position={[
              anchors.padCenter[0] + 1.10,
              anchors.deskSurfaceY + 0.012,
              anchors.padCenter[2] + 0.00,
            ]}
            rotation={[0, Math.PI + 0.26, 0]}
          />

          <DeskRobot
            position={[anchors.projectsCenter[0] + 0.0, anchors.projectsCenter[1] - 1.15, anchors.projectsCenter[2] - 2.20]}
            onClick={() => onSelectView("about")}
          />


          <PlantModel position={[anchors.homelab[0] + 3.80, anchors.groundY, anchors.homelab[2] - 0.35]} />

          <CouchModel position={[anchors.homelab[0] + 3.1, anchors.groundY, anchors.homelab[2] + 5.2]} />

          <DiamondMarker position={anchors.projects} color="#10b981" onClick={() => onSelectView("projects")} />
          <DiamondMarker position={anchors.experienceTop} color="#38bdf8" onClick={() => onSelectView("experience")} />
          <DiamondMarker
            position={[anchors.projectsCenter[0] + 0.0, anchors.projectsCenter[1] + 0.45, anchors.projectsCenter[2] - 2.20]}
            color="#10b981"
            onClick={() => onSelectView("about")}
          />
          <DiamondMarker position={anchors.homelab} color="#38bdf8" onClick={() => onSelectView("homelab")} />
          <DiamondMarker position={anchors.music} color="#10b981" onClick={() => onSelectView("music")} />
        </>
      )}
    </group>
  );
}


function PlantModel({ position }: { position: [number, number, number] }) {
  const { scene } = useGLTF("/models/monstera.glb");

  useMemo(() => {
    scene.position.set(0, 0, 0);
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    scene.position.set(-center.x, -box.min.y, -center.z);
  }, [scene]);

  return (
    <group position={position} scale={1.35}>
      <primitive object={scene} />
    </group>
  );
}

function CouchModel({ position }: { position: [number, number, number] }) {
  const { scene } = useGLTF("/models/couch.glb");

  useMemo(() => {
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const origMat = mesh.material as THREE.MeshStandardMaterial;
        mesh.material = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#7c8598"),
          normalMap: origMat?.normalMap || null,
          roughness: 0.85,
          metalness: 0.05,
        });
        mesh.material.needsUpdate = true;
      }
    });

    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    scene.position.set(-center.x, -box.min.y, -center.z);
  }, [scene]);

  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]} scale={2.1}>
      <primitive object={scene} />
    </group>
  );
}

function RoomProps() {
  return <group />;
}

export default function DeskScene({ currentView, onSelectView }: SceneProps) {
  return (
    <div className="w-full h-full cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [-4.8, 4.2, 6.2], fov: 44 }}
        gl={{
          antialias: true,
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <color attach="background" args={["#090a0f"]} />

        <ambientLight intensity={1.0} color="#cbd5e1" />
        <directionalLight position={[-3, 6, 3]} intensity={1.2} color="#fed7aa" />
        <pointLight position={[-1.9, 1.9, -1.2]} intensity={2.2} color="#fbbf24" distance={2.5} />

        <CameraRig view={currentView} />

        <Suspense fallback={null}>
          <BakedRoom onSelectView={onSelectView} />
          <RoomProps />
        </Suspense>

        <OrbitControls
          makeDefault
          target={[0.3, 1.1, -0.45]}
          enableZoom={true}
          enablePan={false}
          enableRotate={true}
          enableDamping={true}
          dampingFactor={0.05}
          minDistance={1.5}
          maxDistance={9.5}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minAzimuthAngle={-Math.PI / 2.2}
          maxAzimuthAngle={Math.PI / 2.2}
        />
      </Canvas>
    </div>
  );
}

useGLTF.preload("/models/room-lit.glb");
useGLTF.preload("/models/keyboard.glb");
useGLTF.preload("/models/monstera.glb");
useGLTF.preload("/models/couch.glb");
useGLTF.preload("/models/street-lamp.glb");
useGLTF.preload("/models/mouse.glb");
useGLTF.preload("/models/desk.glb");