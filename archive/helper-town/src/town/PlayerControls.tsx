import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LANDMARKS, PLAZA_SIZE, PROP_COLLIDERS, planToWorld } from "./coords";
import { Person, type PersonAnimState } from "./Person";

export interface PlayerControlsProps {
  /** Ref to Ada's live world position so we can detect proximity for E interaction. */
  adaPositionRef: React.MutableRefObject<THREE.Vector3>;
  /** Called whenever player enters or leaves interaction range of Ada. */
  onNearAdaChange: (near: boolean) => void;
  /** Called when the player presses E. */
  onInteractKey: () => void;
  /** Optional world focus point during guided demo beats (null = normal third-person follow). */
  cameraFocusPoint?: [number, number, number] | null;
}

const WALK_SPEED = 2.65; // comfortable courtyard brisk walk
const PLAYER_RADIUS = 0.42;

function resolveCollisions(x: number, z: number): [number, number] {
  // Continuous collar bounds (keep inside 20 x 20 m plaza with margin from walls)
  let cx = THREE.MathUtils.clamp(x, 1.0, PLAZA_SIZE - 1.0);
  let cz = THREE.MathUtils.clamp(z, 1.0, PLAZA_SIZE - 0.8);

  // Push out of solid prop AABBs
  for (const box of PROP_COLLIDERS) {
    const closestX = THREE.MathUtils.clamp(cx, box.minX, box.maxX);
    const closestZ = THREE.MathUtils.clamp(cz, box.minZ, box.maxZ);
    const dx = cx - closestX;
    const dz = cz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = PLAYER_RADIUS - dist;
        cx += (dx / dist) * push;
        cz += (dz / dist) * push;
      } else {
        // Inside AABB: push along shallowest axis
        const penLeft = Math.abs(cx - box.minX);
        const penRight = Math.abs(box.maxX - cx);
        const penTop = Math.abs(cz - box.minZ);
        const penBottom = Math.abs(box.maxZ - cz);
        const m = Math.min(penLeft, penRight, penTop, penBottom);
        if (m === penLeft) cx = box.minX - PLAYER_RADIUS;
        else if (m === penRight) cx = box.maxX + PLAYER_RADIUS;
        else if (m === penTop) cz = box.minZ - PLAYER_RADIUS;
        else cz = box.maxZ + PLAYER_RADIUS;
      }
    }
  }

  return [cx, cz];
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function PlayerControls({
  adaPositionRef,
  onNearAdaChange,
  onInteractKey,
  cameraFocusPoint,
}: PlayerControlsProps) {
  const { camera, gl } = useThree();
  const startWorld = planToWorld(LANDMARKS.playerStart.x, LANDMARKS.playerStart.y);

  const playerPosRef = useRef(new THREE.Vector3(...startWorld));
  // Face north (-Z -> yaw = Math.PI in Three.js where +Z is yaw=0)
  const playerYawRef = useRef(Math.PI);
  // Camera yaw: 0 means looking north (-Z) from behind the player (+Z)
  const camYawRef = useRef(0.05);
  const camPitchRef = useRef(0.16);
  const [animState, setAnimState] = useState<PersonAnimState>("idle");
  const animStateRef = useRef<PersonAnimState>("idle");

  const keysRef = useRef<Record<string, boolean>>({});
  const rmbDraggingRef = useRef(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const nearAdaRef = useRef(false);
  const onInteractRef = useRef(onInteractKey);
  onInteractRef.current = onInteractKey;
  const onNearAdaRef = useRef(onNearAdaChange);
  onNearAdaRef.current = onNearAdaChange;

  const timerRef = useRef(new THREE.Timer());
  const smoothCamPos = useRef(new THREE.Vector3(startWorld[0] + 0.55, 2.05, startWorld[2] + 3.6));
  const smoothLookAt = useRef(new THREE.Vector3(startWorld[0] + 0.4, 1.45, startWorld[2] - 5.0));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      keysRef.current[code] = true;
      if (code === "KeyE" && !e.repeat) {
        onInteractRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
      rmbDraggingRef.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    const dom = gl.domElement;
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 2 || e.button === 0) {
        rmbDraggingRef.current = true;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onMouseUp = () => {
      rmbDraggingRef.current = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      const locked = document.pointerLockElement === dom;
      if (!rmbDraggingRef.current && !locked) return;
      const dx = locked ? e.movementX : e.clientX - lastMouseRef.current.x;
      const dy = locked ? e.movementY : e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      camYawRef.current -= dx * 0.0045;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.0035, -0.18, 0.55);
    };

    dom.addEventListener("contextmenu", onContextMenu);
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      dom.removeEventListener("contextmenu", onContextMenu);
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [gl]);

  useFrame(() => {
    const timer = timerRef.current;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);

    const keys = keysRef.current;
    const forwardInput =
      (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const rightInput =
      (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);

    const isMoving = forwardInput !== 0 || rightInput !== 0;

    if (isMoving) {
      // Camera forward on XZ plane when camYaw = 0 is (0, -1) [North]
      const sinY = Math.sin(camYawRef.current);
      const cosY = Math.cos(camYawRef.current);
      const fwdX = -sinY;
      const fwdZ = -cosY;
      const rightX = cosY;
      const rightZ = -sinY;

      let moveX = fwdX * forwardInput + rightX * rightInput;
      let moveZ = fwdZ * forwardInput + rightZ * rightInput;
      const len = Math.hypot(moveX, moveZ);
      if (len > 0.001) {
        moveX /= len;
        moveZ /= len;
        const nextX = playerPosRef.current.x + moveX * WALK_SPEED * dt;
        const nextZ = playerPosRef.current.z + moveZ * WALK_SPEED * dt;
        const [rx, rz] = resolveCollisions(nextX, nextZ);
        playerPosRef.current.x = rx;
        playerPosRef.current.z = rz;

        const targetYaw = Math.atan2(moveX, moveZ);
        playerYawRef.current = lerpAngle(playerYawRef.current, targetYaw, 1 - Math.exp(-10 * dt));
      }
    }

    const nextAnim: PersonAnimState = isMoving ? "walk" : "idle";
    if (nextAnim !== animStateRef.current) {
      animStateRef.current = nextAnim;
      setAnimState(nextAnim);
    }

    // Check distance to Ada (2.9 m generous grandma-friendly interaction radius)
    const distToAda = Math.hypot(
      playerPosRef.current.x - adaPositionRef.current.x,
      playerPosRef.current.z - adaPositionRef.current.z,
    );
    const isNear = distToAda <= 3.1;
    if (isNear !== nearAdaRef.current) {
      nearAdaRef.current = isNear;
      onNearAdaRef.current(isNear);
    }

    // Third-person over-the-shoulder camera (offset slightly right of player)
    const camYaw = camYawRef.current;
    const camPitch = camPitchRef.current;
    const sinY = Math.sin(camYaw);
    const cosY = Math.cos(camYaw);
    const backDist = 3.55;
    const rightOffset = 0.55;

    const desiredCamX =
      playerPosRef.current.x + sinY * backDist * Math.cos(camPitch) + cosY * rightOffset;
    const desiredCamY = Math.max(1.15, 1.72 + Math.sin(camPitch) * backDist);
    const desiredCamZ =
      playerPosRef.current.z + cosY * backDist * Math.cos(camPitch) - sinY * rightOffset;

    // Keep camera inside the south setback / courtyard collar
    const clampedCamX = THREE.MathUtils.clamp(desiredCamX, 0.7, PLAZA_SIZE - 0.7);
    const clampedCamZ = THREE.MathUtils.clamp(desiredCamZ, 0.7, PLAZA_SIZE + 1.85);

    const lookTarget = cameraFocusPoint
      ? new THREE.Vector3(
          THREE.MathUtils.lerp(playerPosRef.current.x, cameraFocusPoint[0], 0.72),
          THREE.MathUtils.lerp(1.45, cameraFocusPoint[1], 0.72),
          THREE.MathUtils.lerp(playerPosRef.current.z, cameraFocusPoint[2], 0.72),
        )
      : new THREE.Vector3(
          playerPosRef.current.x - sinY * 4.5 + cosY * 0.3,
          1.42 - camPitch * 1.1,
          playerPosRef.current.z - cosY * 4.5 - sinY * 0.3,
        );

    const alpha = 1 - Math.exp(-7.5 * dt);
    smoothCamPos.current.lerp(new THREE.Vector3(clampedCamX, desiredCamY, clampedCamZ), alpha);
    smoothLookAt.current.lerp(lookTarget, alpha);

    camera.position.copy(smoothCamPos.current);
    camera.lookAt(smoothLookAt.current);
  });

  return (
    <Person
      modelUrl="/town/characters/player.glb"
      gender="m"
      initialPosition={startWorld}
      initialYaw={Math.PI}
      animState={animState}
      externalTransform={{
        position: playerPosRef,
        yaw: playerYawRef,
      }}
    />
  );
}
