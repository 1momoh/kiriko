import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export type PersonAnimState = "idle" | "walk" | "talk";

export interface PersonProps {
  modelUrl: string;
  gender: "f" | "m";
  initialPosition: [number, number, number];
  initialYaw?: number;
  animState: PersonAnimState;
  /** Optional target waypoints in world XZ coordinates. Person walks them in order. */
  waypoints?: Array<[number, number]>;
  /** Called once when the person reaches the final waypoint. */
  onArrive?: () => void;
  /** Optional world position to face when standing still (idle / talk). */
  lookAtTarget?: [number, number] | null;
  /** Live world position ref updated every frame (used by crown & proximity checks). */
  positionRef?: React.MutableRefObject<THREE.Vector3>;
  /** Walk speed in m/s (matched to Rocketbox neutral walk stride). */
  walkSpeed?: number;
  /** Optional external transform control (used by PlayerControls). */
  externalTransform?: {
    position: React.MutableRefObject<THREE.Vector3>;
    yaw: React.MutableRefObject<number>;
  };
}

// Module-level caches so each FBX is only fetched and parsed once.
const fbxClipCache = new Map<string, Promise<THREE.AnimationClip | null>>();

function getAnimUrl(gender: "f" | "m", kind: PersonAnimState): string {
  switch (kind) {
    case "walk":
      return `/town/animations/${gender}_walk_neutral.max.fbx`;
    case "talk":
      return `/town/animations/${gender}_gestic_talk_neutral_01.max.fbx`;
    case "idle":
    default:
      return `/town/animations/${gender}_idle_breathe_01.max.fbx`;
  }
}

function loadFbxClip(url: string): Promise<THREE.AnimationClip | null> {
  const existing = fbxClipCache.get(url);
  if (existing) return existing;

  const promise = new Promise<THREE.AnimationClip | null>((resolve) => {
    const loader = new FBXLoader();
    loader.load(
      url,
      (fbx) => {
        const clip = fbx.animations && fbx.animations.length > 0 ? fbx.animations[0] : null;
        resolve(clip);
      },
      undefined,
      (err) => {
        console.warn(`[Kiriko Town] Could not load animation ${url}:`, err);
        resolve(null);
      },
    );
  });

  fbxClipCache.set(url, promise);
  return promise;
}

function normalizeBoneName(name: string): string {
  return name.replace(/[\s_]+/g, "").toLowerCase();
}

/**
 * Retargets a Rocketbox FBX AnimationClip (underscore bone names, cm units)
 * onto a Rocketbox GLB rig (space bone names, Bip01 scaled at 0.01).
 */
function retargetRocketboxClip(
  sourceClip: THREE.AnimationClip,
  root: THREE.Object3D,
  clipName: string,
): THREE.AnimationClip {
  const boneMap = new Map<string, string>();
  root.traverse((obj) => {
    if (obj.name) {
      boneMap.set(normalizeBoneName(obj.name), obj.name);
    }
  });

  const tracks: THREE.KeyframeTrack[] = [];

  for (const track of sourceClip.tracks) {
    const dotIdx = track.name.lastIndexOf(".");
    if (dotIdx === -1) continue;
    const rawBone = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);

    // Skip scale tracks (GLB Bip01 uses 0.01 scale) and Footsteps helper
    if (prop === "scale") continue;
    if (rawBone.toLowerCase().includes("footsteps")) continue;

    const targetBone = boneMap.get(normalizeBoneName(rawBone));
    if (!targetBone) continue;

    if (prop === "quaternion") {
      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${targetBone}.quaternion`,
          Array.from(track.times),
          Array.from(track.values),
        ),
      );
    } else if (prop === "position" && targetBone === "Bip01") {
      // Keep natural vertical hip bob (cm -> m), pin X and Z to 0 for in-place motion
      const vals = new Float32Array(track.values.length);
      for (let i = 0; i < track.values.length; i += 3) {
        vals[i] = 0;
        vals[i + 1] = track.values[i + 1] * 0.01;
        vals[i + 2] = 0;
      }
      tracks.push(
        new THREE.VectorKeyframeTrack(`${targetBone}.position`, Array.from(track.times), vals),
      );
    }
  }

  return new THREE.AnimationClip(clipName, sourceClip.duration, tracks);
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function Person({
  modelUrl,
  gender,
  initialPosition,
  initialYaw = 0,
  animState,
  waypoints,
  onArrive,
  lookAtTarget,
  positionRef,
  walkSpeed = 1.32,
  externalTransform,
}: PersonProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [sceneObj, setSceneObj] = useState<THREE.Object3D | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Partial<Record<PersonAnimState, THREE.AnimationAction>>>({});
  const currentActionRef = useRef<PersonAnimState | null>(null);
  const timerRef = useRef(new THREE.Timer());

  // Path-following state
  const posRef = useRef(new THREE.Vector3(...initialPosition));
  const yawRef = useRef(initialYaw);
  const wpIndexRef = useRef(0);
  const arrivedRef = useRef(false);
  const onArriveRef = useRef(onArrive);
  onArriveRef.current = onArrive;

  // Reset waypoint index when waypoints prop changes
  const waypointsKey = waypoints ? waypoints.map((w) => `${w[0]},${w[1]}`).join("|") : "";
  useEffect(() => {
    wpIndexRef.current = 0;
    arrivedRef.current = false;
  }, [waypointsKey]);

  // Load GLB with MeshoptDecoder + load & bind official Rocketbox FBX animations
  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      modelUrl,
      async (gltf) => {
        if (cancelled) return;
        const root = gltf.scene;

        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              if (m && "roughness" in m) {
                const std = m as THREE.MeshStandardMaterial;
                // Keep civilian clothes and skin natural/matte under warm sun
                if (std.roughness < 0.55) std.roughness = 0.68;
                std.envMapIntensity = 0.7;
              }
            }
          }
        });

        // Ground the character soles cleanly at y = 0
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        if (isFinite(box.min.y) && Math.abs(box.min.y) < 2) {
          root.position.y -= box.min.y;
        }

        const mixer = new THREE.AnimationMixer(root);
        mixerRef.current = mixer;

        const [idleRaw, walkRaw, talkRaw] = await Promise.all([
          loadFbxClip(getAnimUrl(gender, "idle")),
          loadFbxClip(getAnimUrl(gender, "walk")),
          loadFbxClip(getAnimUrl(gender, "talk")),
        ]);

        if (cancelled) {
          mixer.stopAllAction();
          return;
        }

        const actions: Partial<Record<PersonAnimState, THREE.AnimationAction>> = {};
        if (idleRaw) {
          actions.idle = mixer.clipAction(retargetRocketboxClip(idleRaw, root, "idle"));
        }
        if (walkRaw) {
          actions.walk = mixer.clipAction(retargetRocketboxClip(walkRaw, root, "walk"));
        }
        if (talkRaw) {
          actions.talk = mixer.clipAction(retargetRocketboxClip(talkRaw, root, "talk"));
        }
        actionsRef.current = actions;

        const startKey: PersonAnimState = actions[animState] ? animState : "idle";
        const startAction = actions[startKey];
        if (startAction) {
          startAction.reset().play();
          currentActionRef.current = startKey;
        }

        setSceneObj(root);
      },
      undefined,
      (err) => {
        console.error(`[Kiriko Town] Failed to load character ${modelUrl}:`, err);
      },
    );

    return () => {
      cancelled = true;
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current = null;
      }
      actionsRef.current = {};
      currentActionRef.current = null;
    };
  }, [modelUrl, gender]);

  // Crossfade when animState changes
  const desiredAnimRef = useRef<PersonAnimState>(animState);
  desiredAnimRef.current = animState;

  useFrame(() => {
    const timer = timerRef.current;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);

    let effectiveAnim: PersonAnimState = desiredAnimRef.current;

    if (externalTransform) {
      posRef.current.copy(externalTransform.position.current);
      yawRef.current = externalTransform.yaw.current;
    } else if (waypoints && waypoints.length > 0 && !arrivedRef.current) {
      const target = waypoints[Math.min(wpIndexRef.current, waypoints.length - 1)];
      const dx = target[0] - posRef.current.x;
      const dz = target[1] - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        posRef.current.x = target[0];
        posRef.current.z = target[1];
        if (wpIndexRef.current < waypoints.length - 1) {
          wpIndexRef.current += 1;
        } else {
          arrivedRef.current = true;
          onArriveRef.current?.();
        }
      } else {
        effectiveAnim = "walk";
        const step = Math.min(dist, walkSpeed * dt);
        posRef.current.x += (dx / dist) * step;
        posRef.current.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        yawRef.current = lerpAngle(yawRef.current, targetYaw, 1 - Math.exp(-8 * dt));
      }
    } else if (lookAtTarget) {
      const dx = lookAtTarget[0] - posRef.current.x;
      const dz = lookAtTarget[1] - posRef.current.z;
      if (Math.hypot(dx, dz) > 0.1) {
        const targetYaw = Math.atan2(dx, dz);
        yawRef.current = lerpAngle(yawRef.current, targetYaw, 1 - Math.exp(-6 * dt));
      }
    }

    // Apply transform
    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = yawRef.current;
    }

    if (positionRef) {
      positionRef.current.copy(posRef.current);
    }

    // Switch animation action smoothly if needed
    const actions = actionsRef.current;
    const nextAction = actions[effectiveAnim] ?? actions.idle;
    if (nextAction && currentActionRef.current !== effectiveAnim) {
      const prevAction = currentActionRef.current ? actions[currentActionRef.current] : undefined;
      nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (prevAction && prevAction !== nextAction) {
        prevAction.crossFadeTo(nextAction, 0.28, true);
      }
      currentActionRef.current = effectiveAnim;
    }

    if (mixerRef.current) {
      mixerRef.current.update(dt);
    }
  });

  return (
    <group ref={groupRef} position={initialPosition} rotation={[0, initialYaw, 0]}>
      {sceneObj ? (
        <primitive object={sceneObj} />
      ) : (
        /* Temporary subtle loading indicator only while the GLB streams in */
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.34, 24]} />
          <meshBasicMaterial color="#B9904F" transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
}
