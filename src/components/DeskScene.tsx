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
  overview: { pos: [6.2, 6.4, 8.4], lookAt: [0.65, 1.45, -0.45] },
  projects: { pos: [-0.45, 1.4, 1.35], lookAt: [-0.45, 1.32, 0.1] },
  about: { pos: [0.25, 1.62, 1.45], lookAt: [0.28, 1.35, -0.15] },
  experience: { pos: [1.5, 1.95, 1.35], lookAt: [1.5, 1.82, -0.6] },
  homelab: { pos: [1.8, 1.45, 0.9], lookAt: [1.8, 1.1, -0.3] },
  music: { pos: [0.75, 1.45, 0.65], lookAt: [0.75, 1.15, -0.95] },
  contact: { pos: [0.2, 1.28, 1.15], lookAt: [0.2, 0.95, 0.35] },
};

function CameraRig({
  view,
  dynamicTargets,
}: {
  view: ViewTarget;
  dynamicTargets: Record<ViewTarget, { pos: [number, number, number]; lookAt: [number, number, number] }>;
}) {
  const controls = useThree((state) => state.controls) as unknown as {
    target: THREE.Vector3;
    update: () => void;
    addEventListener: (event: string, cb: () => void) => void;
    removeEventListener: (event: string, cb: () => void) => void;
  } | null;

  const isTransitioningOverview = useRef(false);
  const prevView = useRef<ViewTarget>(view);

  useEffect(() => {
    if (view === "overview" && prevView.current !== "overview") {
      isTransitioningOverview.current = true;
    }
    prevView.current = view;
  }, [view]);

  // Immediately stop pulling the camera the instant the user drags or scrolls!
  useEffect(() => {
    const cancelTransition = () => {
      isTransitioningOverview.current = false;
    };

    if (controls) {
      controls.addEventListener("start", cancelTransition);
    }
    window.addEventListener("wheel", cancelTransition, { passive: true });

    return () => {
      if (controls) {
        controls.removeEventListener("start", cancelTransition);
      }
      window.removeEventListener("wheel", cancelTransition);
    };
  }, [controls]);

  useFrame((state, delta) => {
    const target = dynamicTargets[view];
    if (!target) return;

    if (view !== "overview") {
      easing.damp3(state.camera.position, target.pos, 0.35, delta);
      if (controls) {
        easing.damp3(controls.target, target.lookAt, 0.35, delta);
        controls.update();
      }
    } else if (isTransitioningOverview.current) {
      easing.damp3(state.camera.position, target.pos, 0.35, delta);
      if (controls) {
        easing.damp3(controls.target, target.lookAt, 0.35, delta);
        controls.update();
      }
      const dist = state.camera.position.distanceTo(new THREE.Vector3(...target.pos));
      if (dist < 0.2) {
        isTransitioningOverview.current = false;
      }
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
        <octahedronGeometry args={[0.10, 0]} />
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

// // Typing Robot sitting in the chair facing the desk with cursor-tracking head & eyes
// function DeskRobot({ position, onClick }: { position: [number, number, number]; onClick: () => void }) {
//   const headRef = useRef<THREE.Group>(null);
//   const leftEyeRef = useRef<THREE.Mesh>(null);
//   const rightEyeRef = useRef<THREE.Mesh>(null);
//   const leftArmRef = useRef<THREE.Group>(null);
//   const rightArmRef = useRef<THREE.Group>(null);

//   useFrame((state, delta) => {
//     const t = state.clock.elapsedTime;
//     const { x, y } = state.pointer; // Mouse coords (-1 to +1)

//     // 1. Smooth Head Cursor Tracking
//     if (headRef.current) {
//       const idleY = 0.52 + Math.sin(t * 2.2) * 0.005;
//       easing.damp(headRef.current.position, "y", idleY, 0.2, delta);

//       // Positive X: cursor right -> head turns right
//       const targetRotY = THREE.MathUtils.clamp(x * 0.45, -0.65, 0.65);
      
//       // Negative Y: cursor up -> head tilts up
//       const targetRotX = THREE.MathUtils.clamp(-y * 0.30, -0.35, 0.35);

//       easing.damp(headRef.current.rotation, "y", targetRotY, 0.15, delta);
//       easing.damp(headRef.current.rotation, "x", targetRotX, 0.15, delta);
//     }

//     // 2. Eyes darting directly with the cursor
//     if (leftEyeRef.current && rightEyeRef.current) {
//       const eyeShiftX = THREE.MathUtils.clamp(x * 0.015, -0.012, 0.012);
//       const eyeShiftY = THREE.MathUtils.clamp(y * 0.015, -0.012, 0.012);

//       leftEyeRef.current.position.x = -0.06 + eyeShiftX;
//       leftEyeRef.current.position.y = 0.02 + eyeShiftY;

//       rightEyeRef.current.position.x = 0.06 + eyeShiftX;
//       rightEyeRef.current.position.y = 0.02 + eyeShiftY;
//     }

//     // 3. Fast realistic mechanical key-tapping motion right above the keycaps
//     if (leftArmRef.current && rightArmRef.current) {
//       leftArmRef.current.rotation.x = -0.42 + Math.sin(t * 14) * 0.045;
//       rightArmRef.current.rotation.x = -0.42 + Math.cos(t * 14) * 0.045;
//     }
//   });

//   return (
//     <group
//       position={position}
//       rotation={[0, 0, 0]}
//       scale={2.20}
//       onClick={(e) => {
//         e.stopPropagation();
//         onClick();
//       }}
//     >
//       {/* Torso */}
//       <mesh position={[0, 0.20, 0]}>
//         <boxGeometry args={[0.3, 0.44, 0.22]} />
//         <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
//       </mesh>
//       <mesh position={[0, 0.22, 0.115]}>
//         <boxGeometry args={[0.2, 0.18, 0.01]} />
//         <meshStandardMaterial color="#1e293b" roughness={0.5} />
//       </mesh>
//       <mesh position={[0, 0.22, 0.122]}>
//         <boxGeometry args={[0.12, 0.02, 0.005]} />
//         <meshBasicMaterial color="#34d399" />
//       </mesh>

//       {/* Shoulder Gears */}
//       <mesh position={[-0.17, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
//         <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
//         <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
//       </mesh>
//       <mesh position={[0.17, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
//         <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
//         <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
//       </mesh>

//       {/* Left Arm reaching forward directly onto the keycaps */}
//       <group ref={leftArmRef} position={[-0.19, 0.32, 0]}>
//         {/* Upper arm */}
//         <mesh position={[0, -0.09, 0.11]} rotation={[-0.50, 0, 0.10]}>
//           <boxGeometry args={[0.05, 0.24, 0.05]} />
//           <meshStandardMaterial color="#f8fafc" roughness={0.3} />
//         </mesh>
//         {/* Forearm & Hands reaching over the keys */}
//         <mesh position={[0.03, -0.19, 0.29]} rotation={[-1.02, 0, -0.05]}>
//           <boxGeometry args={[0.06, 0.22, 0.04]} />
//           <meshStandardMaterial color="#1e293b" roughness={0.5} />
//         </mesh>
//       </group>

//       {/* Right Arm reaching forward directly onto the keycaps */}
//       <group ref={rightArmRef} position={[0.19, 0.32, 0]}>
//         {/* Upper arm */}
//         <mesh position={[0, -0.09, 0.11]} rotation={[-0.50, 0, -0.10]}>
//           <boxGeometry args={[0.05, 0.24, 0.05]} />
//           <meshStandardMaterial color="#f8fafc" roughness={0.3} />
//         </mesh>
//         {/* Forearm & Hands reaching over the keys */}
//         <mesh position={[-0.03, -0.19, 0.29]} rotation={[-1.02, 0, 0.05]}>
//           <boxGeometry args={[0.06, 0.22, 0.04]} />
//           <meshStandardMaterial color="#1e293b" roughness={0.5} />
//         </mesh>
//       </group>

//       {/* Head with dynamic cursor-tracking */}
//       <group ref={headRef} position={[0, 0.52, 0]} scale={1.15}>
//         <mesh>
//           <boxGeometry args={[0.34, 0.26, 0.26]} />
//           <meshStandardMaterial color="#ffffff" roughness={0.2} metalness={0.1} />
//         </mesh>
//         {/* Screen Face */}
//         <mesh position={[0, 0, 0.132]}>
//           <planeGeometry args={[0.26, 0.18]} />
//           <meshBasicMaterial color="#0f172a" />
//         </mesh>
        
//         {/* Left Glowing Eye (Ref-tracked) */}
//         <mesh ref={leftEyeRef} position={[-0.06, 0.02, 0.135]}>
//           <planeGeometry args={[0.04, 0.045]} />
//           <meshBasicMaterial color="#34d399" />
//         </mesh>
        
//         {/* Right Glowing Eye (Ref-tracked) */}
//         <mesh ref={rightEyeRef} position={[0.06, 0.02, 0.135]}>
//           <planeGeometry args={[0.04, 0.045]} />
//           <meshBasicMaterial color="#34d399" />
//         </mesh>
        
//         {/* Smile */}
//         <mesh position={[0, -0.04, 0.135]}>
//           <planeGeometry args={[0.07, 0.015]} />
//           <meshBasicMaterial color="#34d399" />
//         </mesh>

//         {/* Ear Boltes */}
//         <mesh position={[-0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
//           <cylinderGeometry args={[0.055, 0.055, 0.03, 12]} />
//           <meshStandardMaterial color="#334155" metalness={0.7} />
//         </mesh>
//         <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
//           <cylinderGeometry args={[0.055, 0.055, 0.03, 12]} />
//           <meshStandardMaterial color="#334155" metalness={0.7} />
//         </mesh>

//         {/* Antennae */}
//         <mesh position={[-0.08, 0.18, 0]}>
//           <cylinderGeometry args={[0.007, 0.007, 0.1]} />
//           <meshStandardMaterial color="#334155" />
//         </mesh>
//         <mesh position={[0.08, 0.18, 0]}>
//           <cylinderGeometry args={[0.007, 0.007, 0.1]} />
//           <meshStandardMaterial color="#334155" />
//         </mesh>
//         <mesh position={[-0.08, 0.24, 0]}>
//           <sphereGeometry args={[0.02]} />
//           <meshBasicMaterial color="#34d399" />
//         </mesh>
//         <mesh position={[0.08, 0.24, 0]}>
//           <sphereGeometry args={[0.02]} />
//           <meshBasicMaterial color="#34d399" />
//         </mesh>
//       </group>
//     </group>
//   );
// }


// Helper sub-component for an articulated mechanical robot hand with 4 typing fingers + thumb
function RobotArm({
  side,
  armRef,
  fingerRefs,
}: {
  side: "left" | "right";
  armRef: React.RefObject<THREE.Group | null>;
  fingerRefs: React.MutableRefObject<(THREE.Group | null)[]>;
}) {
  const isLeft = side === "left";
  const sign = isLeft ? -1 : 1;

  return (
    <group ref={armRef} position={[sign * 0.19, 0.32, 0]}>
      {/* 1. White Upper Arm */}
      <mesh position={[0, -0.09, 0.08]} rotation={[-0.45, 0, -sign * 0.08]}>
        <boxGeometry args={[0.05, 0.22, 0.05]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
      </mesh>

      {/* 2. Dark Metallic Elbow Joint */}
      <mesh position={[sign * -0.01, -0.18, 0.14]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 0.06, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* 3. Forearm reaching forward */}
      <mesh position={[sign * -0.02, -0.19, 0.23]} rotation={[-1.25, 0, 0]}>
        <boxGeometry args={[0.048, 0.18, 0.048]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
      </mesh>

      {/* 4. Wrist Joint */}
      <mesh position={[sign * -0.02, -0.21, 0.32]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.055, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* 5. Articulated Hand (Palm + 4 Fingers + Thumb) */}
      {/* <group position={[sign * -0.02, -0.205, 0.365]} rotation={[0.15, 0, 0]}> */}
      <group position={[sign * -0.02, -0.205, 0.365]} rotation={[0.15, 0, 0]} scale={1.35}>
        {/* Dark Wrist Cuff */}
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[0.065, 0.024, 0.02]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>

        {/* White Mechanical Palm */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.078, 0.02, 0.065]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.1} />
        </mesh>

        {/* 4 Individual Typing Fingers with Dark Knuckles */}
        {[-0.026, -0.009, 0.009, 0.026].map((xOff, i) => (
          <group
            key={i}
            ref={(el) => {
              fingerRefs.current[i] = el;
            }}
            position={[xOff, 0, 0.034]}
          >
            {/* Dark Knuckle Joint */}
            <mesh>
              <boxGeometry args={[0.013, 0.016, 0.012]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} />
            </mesh>
            {/* Finger Segment 1 */}
            <mesh position={[0, -0.004, 0.018]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.012, 0.012, 0.028]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
            {/* Dark Fingertip Joint */}
            <mesh position={[0, -0.012, 0.034]} rotation={[0.6, 0, 0]}>
              <boxGeometry args={[0.011, 0.011, 0.018]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Angled Thumb on the inner side hovering over Spacebar */}
        <group position={[-sign * 0.044, -0.004, 0.012]} rotation={[0.2, -sign * 0.45, 0]}>
          <mesh>
            <boxGeometry args={[0.014, 0.014, 0.028]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.005, 0.018]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.012, 0.012, 0.016]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// Typing Robot sitting in the chair facing the desk with cursor-tracking head & articulated typing hands
function DeskRobot({ position, onClick }: { position: [number, number, number]; onClick: () => void }) {
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftFingers = useRef<(THREE.Group | null)[]>([]);
  const rightFingers = useRef<(THREE.Group | null)[]>([]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const { x, y } = state.pointer;

    // 1. Smooth Head Cursor Tracking
    if (headRef.current) {
      const idleY = 0.58 + Math.sin(t * 2.2) * 0.005;
      easing.damp(headRef.current.position, "y", idleY, 0.2, delta);

      const targetRotY = THREE.MathUtils.clamp(x * 0.45, -0.65, 0.65);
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

    // 3. Subtle forearm hover + individual finger keystroke waves!
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -0.36 + Math.sin(t * 8) * 0.025;
      rightArmRef.current.rotation.x = -0.36 + Math.cos(t * 8) * 0.025;
    }

    leftFingers.current.forEach((finger, i) => {
      if (finger) {
        finger.rotation.x = 0.1 + Math.max(0, Math.sin(t * 16 + i * 1.4)) * 0.35;
      }
    });
    rightFingers.current.forEach((finger, i) => {
      if (finger) {
        finger.rotation.x = 0.1 + Math.max(0, Math.cos(t * 16 + i * 1.7)) * 0.35;
      }
    });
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

      {/* Articulated Left & Right Arms with Typing Fingers */}
      <RobotArm side="left" armRef={leftArmRef} fingerRefs={leftFingers} />
      <RobotArm side="right" armRef={rightArmRef} fingerRefs={rightFingers} />

      {/* Head with dynamic cursor-tracking */}
      <group ref={headRef} position={[0, 0.58, 0]} scale={1.15}>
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

        {/* Ear Bolts */}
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


function RealChair({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  const { scene } = useGLTF("/models/chair.glb");

  const { clonedScene, finalScale } = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.roughness = 0.55;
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

    // Center horizontally and put caster wheels flat on floor Y = 0
    clone.position.set(-center.x, -box.min.y, -center.z);

    // Ergonomic office chair height (~1.15 to 1.25 units)
    const maxDim = Math.max(size.x, size.y, size.z);
    const s = maxDim > 0 ? 2.20 / maxDim : 1;

    return { clonedScene: clone, finalScale: s };
  }, [scene]);

  return (
    <group position={position} rotation={rotation} scale={finalScale}>
      <primitive object={clonedScene} />
    </group>
  );
}

// Sleek 3D Smartphone resting on the desk for Contact view
function DeskPhone({ position, onClick }: { position: [number, number, number]; onClick: () => void }) {
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (pulseRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.15;
      pulseRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group
      position={position}
      rotation={[0, -0.35, 0]}
      scale={2.50}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Sleek Titanium / Matte Black Phone Body */}
      <mesh position={[0, 0.008, 0]}>
        <boxGeometry args={[0.13, 0.016, 0.26]} />
        <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.8} />
      </mesh>

      {/* Dark OLED Screen */}
      <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.115, 0.24]} />
        <meshBasicMaterial color="#090d16" />
      </mesh>

      {/* Glowing Emerald Notification Bar on Lock Screen */}
      <mesh position={[0, 0.0175, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.095, 0.032]} />
        <meshBasicMaterial color="#064e3b" />
      </mesh>

      {/* Pulsing Emerald Notification Dot */}
      <mesh ref={pulseRef} position={[-0.032, 0.018, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.007, 16]} />
        <meshBasicMaterial color="#34d399" />
      </mesh>

      {/* Subtle Bottom Home Indicator */}
      <mesh position={[0, 0.0175, 0.105]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.045, 0.004]} />
        <meshBasicMaterial color="#64748b" />
      </mesh>
    </group>
  );
}

// 3D Hardcover Notebook & Tilted Pen resting on the desk opposite the phone
function DeskBookAndPen({
  position,
  rotation = [0, 0.22, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} scale={1.35}>
      {/* Bottom Hardcover */}
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[0.36, 0.012, 0.48]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.1} />
      </mesh>

      {/* Cream Paper Pages Block */}
      <mesh position={[0.006, 0.024, 0]}>
        <boxGeometry args={[0.335, 0.026, 0.455]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </mesh>

      {/* Top Hardcover */}
      <mesh position={[0, 0.042, 0]}>
        <boxGeometry args={[0.36, 0.01, 0.48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.15} />
      </mesh>

      {/* Spine Binding on Left Edge (no Z-fighting!) */}
      <mesh position={[-0.183, 0.024, 0]}>
        <boxGeometry args={[0.012, 0.048, 0.482]} />
        <meshStandardMaterial color="#10b981" roughness={0.5} metalness={0.2} />
      </mesh>

      {/* Elastic Bookmark Band / Emerald Accent Stripe */}
      <mesh position={[0.11, 0.048, 0]}>
        <boxGeometry args={[0.024, 0.003, 0.484]} />
        <meshStandardMaterial color="#10b981" roughness={0.5} />
      </mesh>

      {/* Subtle Label Plaque on Cover */}
      <mesh position={[-0.02, 0.048, -0.08]}>
        <boxGeometry args={[0.16, 0.002, 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.4} />
      </mesh>

      {/* Tilted Sleek Pen resting diagonally across the book cover */}
      <group position={[0.02, 0.056, 0.06]} rotation={[Math.PI / 2, 0, -0.58]}>
        {/* Pen Body */}
        <mesh>
          <cylinderGeometry args={[0.01, 0.01, 0.34, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Emerald Grip Ring */}
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.0108, 0.0108, 0.035, 16]} />
          <meshStandardMaterial color="#34d399" roughness={0.35} metalness={0.2} />
        </mesh>
        {/* Silver Pocket Clip */}
        <mesh position={[0.013, -0.07, 0]}>
          <boxGeometry args={[0.004, 0.09, 0.008]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
        </mesh>
        {/* Pen Tip Cone */}
        <mesh position={[0, 0.19, 0]}>
          <coneGeometry args={[0.01, 0.042, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Top Clicker Button */}
        <mesh position={[0, -0.178, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.018, 12]} />
          <meshStandardMaterial color="#10b981" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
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

// Hanging Experience Badge Card with gentle pendulum wave animation
function WavingBadge({
  position,
  color,
  company,
  role,
  tag,
  phase = 0,
}: {
  position: [number, number, number];
  color: string;
  company: string;
  role: string;
  tag: string;
  phase?: number;
}) {
  const pivotRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (pivotRef.current) {
      const t = state.clock.elapsedTime;
      // Gentle natural pendulum sway as if hanging on a lanyard
      pivotRef.current.rotation.z = Math.sin(t * 1.4 + phase) * 0.045;
      pivotRef.current.rotation.x = Math.cos(t * 1.1 + phase) * 0.025;
    }
  });

  return (
    // Pivot sits at the TOP hook on the pegboard so the card swings from the top!
    <group ref={pivotRef} position={position}>
      {/* Peg Hook */}
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.025, 0.025, 0.03]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Lanyard Strap (made longer!) */}
      <mesh position={[0, -0.15, 0.025]}>
        <boxGeometry args={[0.022, 0.30, 0.005]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Metallic Clip */}
      <mesh position={[0, -0.30, 0.028]}>
        <boxGeometry args={[0.04, 0.022, 0.012]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Card Body */}
      <mesh position={[0, -0.44, 0.028]}>
        <boxGeometry args={[0.24, 0.27, 0.012]} />
        <meshBasicMaterial color="#f8fafc" />
      </mesh>

      {/* Colored Header Strip */}
      <mesh position={[0, -0.34, 0.036]}>
        <planeGeometry args={[0.24, 0.07]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Tag on Header Strip */}
      <Text
        position={[0, -0.34, 0.039]}
        fontSize={0.022}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {tag}
      </Text>

      {/* Company Name */}
      <Text
        position={[0, -0.42, 0.038]}
        fontSize={0.025}
        maxWidth={0.21}
        textAlign="center"
        color="#0f172a"
        anchorX="center"
        anchorY="middle"
      >
        {company}
      </Text>

      {/* Role Title */}
      <Text
        position={[0, -0.485, 0.038]}
        fontSize={0.019}
        maxWidth={0.21}
        textAlign="center"
        color="#475569"
        anchorX="center"
        anchorY="middle"
      >
        {role}
      </Text>

      {/* Bottom Barcode Accent */}
      <mesh position={[0, -0.545, 0.036]}>
        <planeGeometry args={[0.16, 0.014]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
    </group>
  );
}

function PegboardBadges({ box }: { box: THREE.Box3 }) {
  if (box.isEmpty()) return null;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  // Spread naturally across the ENTIRE pegboard — well away from the 2 waving cards!
  const stickyNotes = [
    { pos: [-1.18, 0.24, 0.02] as [number, number, number], color: "#fef08a", rot: 0.11 },   // Far Top-Left (Yellow)
    { pos: [-1.05, -0.26, 0.02] as [number, number, number], color: "#6ee7b7", rot: -0.09 }, // Far Bottom-Left (Mint)
    { pos: [-0.74, 0.02, 0.02] as [number, number, number], color: "#7dd3fc", rot: 0.07 },   // Mid-Left (Sky Blue)
    { pos: [0.76, 0.22, 0.02] as [number, number, number], color: "#fbcfe8", rot: -0.10 },   // Mid-Right (Soft Pink)
    { pos: [1.14, -0.05, 0.02] as [number, number, number], color: "#fed7aa", rot: 0.13 },   // Far-Right (Warm Peach)
    { pos: [0.95, -0.32, 0.02] as [number, number, number], color: "#fef08a", rot: -0.07 },  // Far Bottom-Right (Yellow)
    { pos: [-0.04, -0.36, 0.02] as [number, number, number], color: "#c4b5fd", rot: 0.05 },  // Bottom-Center (Lavender)
  ];

  return (
    <group position={[center.x, center.y, center.z]}>
      {/* Restored Emerald Glow Board Backing */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[size.x + 0.08, size.y + 0.08]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.22} />
      </mesh>

      {/* Card 1: Omega RCM Solutions (Full-Time) */}
      <WavingBadge
        position={[-0.32, 0.36, 0]}
        color="#10b981"
        tag="1+ YR FULL-TIME"
        company="Omega RCM Solutions"
        role={"Backend & AI\nSystems Engineer"}
        phase={0}
      />

      {/* Card 2: PeoplePerHour (Freelance) */}
      <WavingBadge
        position={[0.32, 0.36, 0]}
        color="#0ea5e9"
        tag="FREELANCE"
        company="PeoplePerHour"
        role={"AI & Automation\nClient Services"}
        phase={1.8}
      />

      {/* Random Sticky Notes Pinned on the Board */}
      {stickyNotes.map((note, idx) => (
        <group key={idx} position={note.pos} rotation={[0, 0, note.rot]}>
          <mesh>
            <boxGeometry args={[0.09, 0.09, 0.006]} />
            <meshBasicMaterial color={note.color} />
          </mesh>
          {/* Tiny Pushpin */}
          <mesh position={[0, 0.032, 0.006]}>
            <cylinderGeometry args={[0.008, 0.008, 0.008, 12]} />
            <meshBasicMaterial color="#0f172a" />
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

function BakedRoom({
  onSelectView,
  onAnchorsReady,
}: {
  onSelectView: (view: ViewTarget) => void;
  onAnchorsReady: (targets: Record<ViewTarget, { pos: [number, number, number]; lookAt: [number, number, number] }>) => void;
}) {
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

        if (
          lower.includes("keyboard") || 
          lower.includes("keys") ||
          lower.includes("pad") ||
          lower.includes("deskmat") ||
          lower.includes("mouse") ||
          lower.includes("chair") ||
          (mesh.name.startsWith("projects") && mesh.name.includes("~"))
        ) {
          if (origMat?.color?.getHexString() === "000000" || lower.includes("keyboard") || lower.includes("chair")) {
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
            color: isPureWhite ? new THREE.Color("#e2e8f0") : origMat?.color || new THREE.Color("#e2e8f0"),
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

    // Compute exact dynamic camera targets for smooth gliding to each anchor
    const expCenter = boxes.experience.getCenter(new THREE.Vector3());
    const homelabCenter = boxes.homelab.getCenter(new THREE.Vector3());
    const musicCenter = boxes.music.getCenter(new THREE.Vector3());
    const robotLookAt: [number, number, number] = [projCenter.x, projCenter.y - 0.15, projCenter.z - 2.20];
    const phonePos: [number, number, number] = [
      projCenter.x + 2,
      deskSurfaceY + 0.05,
      projCenter.z - 0.80,
    ];

    onAnchorsReady({
      overview: { pos: [6.2, 6.4, 8.4], lookAt: [0.65, 1.45, -0.45] },
      projects: {
        pos: [projCenter.x - 0.1, projCenter.y + 0.15, projCenter.z + 1.55],
        lookAt: [projCenter.x, projCenter.y, projCenter.z],
      },
      experience: {
        pos: [expCenter.x, expCenter.y, expCenter.z + 1.6],
        lookAt: [expCenter.x, expCenter.y, expCenter.z],
      },
      homelab: {
        pos: [homelabCenter.x - 0.4, homelabCenter.y + 0.35, homelabCenter.z + 1.6],
        lookAt: [homelabCenter.x, homelabCenter.y, homelabCenter.z],
      },
      music: {
        pos: [musicCenter.x - 0.2, musicCenter.y + 0.25, musicCenter.z + 1.4],
        lookAt: [musicCenter.x, musicCenter.y, musicCenter.z],
      },
      about: {
        pos: [robotLookAt[0] - 0.4, robotLookAt[1] + 0.35, robotLookAt[2] + 1.5],
        lookAt: robotLookAt,
      },
      contact: {
        pos: [phonePos[0] + 0.35, phonePos[1] + 0.75, phonePos[2] + 0.55],
        lookAt: phonePos,
      },
    });
  }, [scene, lightmap, onAnchorsReady]);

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

          {/* Sleek 3D Smartphone resting cleanly on top of the black desk */}
          <DeskPhone
            position={[
              anchors.projectsCenter[0] + 2,
              anchors.deskSurfaceY + 0.05 ,
              anchors.projectsCenter[2] - 0.80,
            ]}
            onClick={() => onSelectView("contact")}
          />
          {/* 3D Notebook & Tilted Pen on the opposite side of the desk from the Phone */}
          <DeskBookAndPen
            position={[
              anchors.projectsCenter[0] - 1.80, // X: opposite side of phone (+2)
              anchors.deskSurfaceY + 0.05,      // Y: flush on black tabletop
              anchors.projectsCenter[2] - 0.3, // Z: forward near front of desk
            ]}
            rotation={[0, 0.22, 0]}
          />

          <DiamondMarker
            position={[
              anchors.projectsCenter[0] + 2,
              anchors.deskSurfaceY + 0.3,
              anchors.projectsCenter[2] - 0.80
            ]}
            color="#10b981"
            onClick={() => onSelectView("contact")}
          />

          {/* Real 3D Ergonomic Chair placed on the floor directly under the Robot */}
          <RealChair
            position={[
              anchors.projectsCenter[0] + 0.0,
              anchors.groundY - 0.07,
              anchors.projectsCenter[2] - 2.17,
            ]}
            rotation={[0, Math.PI, 0]}
          />
          <DeskRobot
            position={[anchors.projectsCenter[0] + 0.0, anchors.projectsCenter[1] - 1.15, anchors.projectsCenter[2] - 2.20]}
            onClick={() => onSelectView("about")}
          />


          <PlantModel position={[anchors.homelab[0] + 3.80, anchors.groundY, anchors.homelab[2] - 0.35]} />

          <CouchModel position={[anchors.homelab[0] + 3.1, anchors.groundY, anchors.homelab[2] + 5.2]} />

          <DiamondMarker position={anchors.projects} color="#10b981" onClick={() => onSelectView("projects")} />
          <DiamondMarker position={anchors.experienceTop} color="#10b981" onClick={() => onSelectView("experience")} />
          <DiamondMarker
            position={[anchors.projectsCenter[0] + 0.0, anchors.projectsCenter[1] + 0.80, anchors.projectsCenter[2] - 2.20]}
            color="#10b981"
            onClick={() => onSelectView("about")}
          />
          <DiamondMarker position={anchors.homelab} color="#10b981" onClick={() => onSelectView("homelab")} />
          <DiamondMarker position={anchors.music} color="#10b981" onClick={() => onSelectView("music")} />
        </>
      )}
    </group>
  );
}


// function PlantModel({ position }: { position: [number, number, number] }) {
//   const { scene } = useGLTF("/models/monstera.glb");

//   useMemo(() => {
//     scene.position.set(0, 0, 0);
//     const box = new THREE.Box3().setFromObject(scene);
//     const center = box.getCenter(new THREE.Vector3());
//     scene.position.set(-center.x, -box.min.y, -center.z);
//   }, [scene]);

//   return (
//     <group position={position} scale={1.35}>
//       <primitive object={scene} />
//     </group>
//   );
// }
function PlantModel({ position }: { position: [number, number, number] }) {
  const { scene } = useGLTF("/models/monstera.glb");

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);
    return clone;
  }, [scene]);

  return (
    <group position={position} scale={1.35}>
      <primitive object={clonedScene} />
    </group>
  );
}

function CouchModel({ position }: { position: [number, number, number] }) {
  const { scene } = useGLTF("/models/couch.glb");

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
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

    clone.position.set(0, 0, 0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);
    return clone;
  }, [scene]);

  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]} scale={2.1}>
      <primitive object={clonedScene} />
    </group>
  );
}

function RoomProps() {
  return <group />;
}

export default function DeskScene({ currentView, onSelectView }: SceneProps) {
  const [cameraTargets, setCameraTargets] = useState(CAMERA_POSITIONS);

  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [6.2, 6.4, 8.4], fov: 44 }}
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

        <CameraRig view={currentView} dynamicTargets={cameraTargets} />

        <Suspense fallback={null}>
          <BakedRoom onSelectView={onSelectView} onAnchorsReady={setCameraTargets} />
          <RoomProps />
        </Suspense>

        <OrbitControls
          makeDefault
          target={[0.65, 1.45, -0.45]}
          enableZoom={true}
          enablePan={false}
          enableRotate={true}
          enableDamping={true}
          dampingFactor={0.05}
          minDistance={1.5}
          maxDistance={12}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI / 2 - 0.08}
          // Stops cleanly BEFORE going behind the left/right walls!
          minAzimuthAngle={-Math.PI / 5}   // Left limit (~-36°) — stops before left wall!
          maxAzimuthAngle={Math.PI / 2.4}  // Right limit (~+75°) — keeps your 6.2 load view!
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
useGLTF.preload("/models/chair.glb");