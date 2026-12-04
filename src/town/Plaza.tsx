import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LANDMARKS, PALETTE, PLAZA_SIZE, planToWorld } from "./coords";
import {
  createAwningCanvasTexture,
  createConcreteTextures,
  createPlasterTextures,
  createProofCardTexture,
  createStallFasciaTexture,
  createTimberTexture,
} from "./textures";

export interface PlazaProps {
  /** Incremented whenever an over-budget spend triggers a brief red flash at the stall. */
  stallFlashCount: number;
  /** Whether Ada's finished proof card is posted on the notice board. */
  proofPosted: boolean;
  /** Whether the wax seal has stamped onto the card. */
  proofStamped: boolean;
  /** Actual short finding shown on the posted card. */
  findingSummary: string;
  /** Whether the brushed-brass profit crown should float above Ada's head. */
  crownOnAda: boolean;
  /** Live world position ref of Ada so the crown tracks her head smoothly. */
  adaPositionRef: React.MutableRefObject<THREE.Vector3>;
}

/**
 * Sagging blue canvas awning geometry (2.8 m wide x 1.9 m deep) with gentle catenary dip.
 */
function createSaggingAwningGeometry(width: number, depth: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 18, 12);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Slope down slightly toward the front (+Z = south)
    const slope = ((z + depth / 2) / depth) * -0.26;
    // Gentle catenary sag between the side poles and middle
    const nx = x / (width / 2);
    const nz = z / (depth / 2);
    const sag = -0.075 * (1 - nx * nx * 0.65) * (1 - nz * nz * 0.4);
    pos.setY(i, slope + sag);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Brushed-brass crown: ~28 cm wide band with three broad tips.
 */
function ProfitCrown({
  crownOnAda,
  adaPositionRef,
}: {
  crownOnAda: boolean;
  adaPositionRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const standPos = useMemo(() => {
    const [x, , z] = planToWorld(LANDMARKS.crownStand.x, LANDMARKS.crownStand.y);
    return new THREE.Vector3(x, 1.03, z);
  }, []);
  const currentPos = useRef(standPos.clone());
  const targetPos = useRef(standPos.clone());
  const timerRef = useRef(new THREE.Timer());

  useFrame(() => {
    const timer = timerRef.current;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();

    if (crownOnAda) {
      // Hold crown ~25 cm above Ada's head (~1.70 m tall -> ~1.96 m)
      targetPos.current.set(
        adaPositionRef.current.x,
        1.96 + Math.sin(elapsed * 2.2) * 0.025,
        adaPositionRef.current.z,
      );
    } else {
      targetPos.current.copy(standPos);
    }

    const alpha = 1 - Math.exp(-4.2 * dt);
    currentPos.current.lerp(targetPos.current, alpha);

    if (groupRef.current) {
      groupRef.current.position.copy(currentPos.current);
      groupRef.current.rotation.y = crownOnAda ? elapsed * 0.55 : 0.35;
    }
  });

  // Three broad crown tips arranged around the 0.14 m radius (28 cm wide) band
  const tips = useMemo(() => {
    const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    return angles.map((a) => ({
      x: Math.sin(a) * 0.135,
      z: Math.cos(a) * 0.135,
      rotY: a,
    }));
  }, []);

  return (
    <group ref={groupRef} position={standPos.toArray()}>
      {/* Main brushed-brass band */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.132, 0.075, 32, 1, true]} />
        <meshStandardMaterial
          color={PALETTE.brushedBrass}
          metalness={0.86}
          roughness={0.26}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Top & bottom brass rims for solid thickness */}
      <mesh position={[0, 0.036, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.138, 0.011, 10, 32]} />
        <meshStandardMaterial color={PALETTE.brushedBrass} metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, -0.036, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.133, 0.012, 10, 32]} />
        <meshStandardMaterial color={PALETTE.brushedBrass} metalness={0.86} roughness={0.26} />
      </mesh>
      {/* Three broad tips catching the warm sun */}
      {tips.map((tip, idx) => (
        <mesh
          key={idx}
          position={[tip.x, 0.082, tip.z]}
          rotation={[0, tip.rotY, 0]}
          castShadow
        >
          <coneGeometry args={[0.068, 0.105, 4]} />
          <meshStandardMaterial
            color={PALETTE.brushedBrass}
            metalness={0.88}
            roughness={0.22}
            emissive={PALETTE.brushedBrass}
            emissiveIntensity={crownOnAda ? 0.45 : 0.12}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Money-changing stall at (16.5, 14), counter facing south (+Z).
 * 2.8 m wide x 1.8 m deep x 2.5 m high.
 */
function MoneyChangingStall({
  stallFlashCount,
  timberMap,
}: {
  stallFlashCount: number;
  timberMap: THREE.CanvasTexture;
}) {
  const [sx, , sz] = planToWorld(LANDMARKS.stallCenter.x, LANDMARKS.stallCenter.y);
  const awningMap = useMemo(() => createAwningCanvasTexture(), []);
  const fasciaMap = useMemo(() => createStallFasciaTexture(), []);
  const awningGeo = useMemo(() => createSaggingAwningGeometry(3.0, 2.15), []);

  const flashMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const flashIntensityRef = useRef(0);
  const lastFlashCountRef = useRef(stallFlashCount);
  const timerRef = useRef(new THREE.Timer());

  useEffect(() => {
    return () => {
      awningMap.dispose();
      fasciaMap.dispose();
      awningGeo.dispose();
    };
  }, [awningMap, fasciaMap, awningGeo]);

  useFrame(() => {
    const timer = timerRef.current;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);

    if (stallFlashCount !== lastFlashCountRef.current) {
      lastFlashCountRef.current = stallFlashCount;
      flashIntensityRef.current = 1.0;
    }

    if (flashIntensityRef.current > 0) {
      // Single brief red flash (~0.7s crisp decay)
      flashIntensityRef.current = Math.max(0, flashIntensityRef.current - dt * 1.45);
    }

    if (flashMatRef.current) {
      const f = flashIntensityRef.current;
      flashMatRef.current.emissiveIntensity = f * 1.85;
      flashMatRef.current.color.set(f > 0.05 ? PALETTE.brickRed : PALETTE.timberDark);
    }
  });

  return (
    <group position={[sx, 0, sz]}>
      {/* Main timber counter: 2.8 m wide x 0.95 m high x 0.72 m deep, at front (+Z) */}
      <mesh position={[0, 0.475, 0.54]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.95, 0.72]} />
        <meshStandardMaterial map={timberMap} roughness={0.78} metalness={0.04} />
      </mesh>

      {/* Counter top slab with subtle overhang */}
      <mesh position={[0, 0.96, 0.56]} castShadow receiveShadow>
        <boxGeometry args={[2.92, 0.06, 0.84]} />
        <meshStandardMaterial color={PALETTE.timberMid} roughness={0.68} metalness={0.05} />
      </mesh>

      {/* Brief brick-red alert trim bar along counter front edge */}
      <mesh position={[0, 0.94, 0.99]}>
        <boxGeometry args={[2.84, 0.055, 0.035]} />
        <meshStandardMaterial
          ref={flashMatRef}
          color={PALETTE.timberDark}
          emissive={PALETTE.brickRed}
          emissiveIntensity={0}
          roughness={0.45}
        />
      </mesh>

      {/* Back wall / shelf unit inside the stall */}
      <mesh position={[0, 1.15, -0.82]} castShadow receiveShadow>
        <boxGeometry args={[2.76, 2.3, 0.12]} />
        <meshStandardMaterial color={PALETTE.limewashCream} roughness={0.88} />
      </mesh>
      {/* Timber shelf */}
      <mesh position={[0, 1.25, -0.62]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.06, 0.34]} />
        <meshStandardMaterial map={timberMap} roughness={0.76} />
      </mesh>

      {/* Small brass ledger tray & scale prop on counter */}
      <mesh position={[-0.65, 1.01, 0.52]} castShadow>
        <boxGeometry args={[0.38, 0.035, 0.26]} />
        <meshStandardMaterial color={PALETTE.brushedBrass} metalness={0.78} roughness={0.32} />
      </mesh>

      {/* Four slim timber posts (2.5 m tall) */}
      {[
        [-1.34, 1.25, 0.82],
        [1.34, 1.25, 0.82],
        [-1.34, 1.25, -0.82],
        [1.34, 1.25, -0.82],
      ].map(([px, py, pz], idx) => (
        <mesh key={idx} position={[px, py, pz]} castShadow receiveShadow>
          <boxGeometry args={[0.09, 2.5, 0.09]} />
          <meshStandardMaterial map={timberMap} roughness={0.8} />
        </mesh>
      ))}

      {/* Sagging blue canvas awning */}
      <mesh position={[0, 2.52, 0.08]} geometry={awningGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={awningMap}
          roughness={0.92}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Cream fascia sign facing south (+Z): "Money changing stall" */}
      <mesh position={[0, 2.26, 0.96]} castShadow receiveShadow>
        <boxGeometry args={[2.86, 0.42, 0.06]} />
        <meshStandardMaterial map={fasciaMap} roughness={0.78} />
      </mesh>
    </group>
  );
}

/**
 * Notice board at (9, 18.5), facing south (+Z).
 * 1.8 m wide x 1.2 m high, bottom edge 0.8 m off the ground.
 */
function NoticeBoard({
  proofPosted,
  proofStamped,
  findingSummary,
  timberMap,
}: {
  proofPosted: boolean;
  proofStamped: boolean;
  findingSummary: string;
  timberMap: THREE.CanvasTexture;
}) {
  const [bx, , bz] = planToWorld(LANDMARKS.noticeBoardCenter.x, LANDMARKS.noticeBoardCenter.y);

  // Older quiet reference card on the left
  const oldCardTex = useMemo(
    () =>
      createProofCardTexture({
        title: "Courtyard rules",
        bodyLines: [
          "1. Pay once at start.",
          "2. Limits protect you.",
          "3. Proof before payout.",
        ],
        stamped: false,
      }),
    [],
  );

  // Ada's live proof card at eye level
  const adaCardTex = useMemo(() => {
    const words = findingSummary.split(" ");
    const lines: string[] = [];
    let current = "";
    for (const w of words) {
      if ((current + " " + w).trim().length > 26) {
        lines.push(current.trim());
        current = w;
      } else {
        current = (current + " " + w).trim();
      }
    }
    if (current) lines.push(current);

    return createProofCardTexture({
      title: "Work checked",
      bodyLines: ["Helper: Ada", ...lines.slice(0, 4)],
      stamped: proofStamped,
      stampLabel: "CHECKED",
    });
  }, [findingSummary, proofStamped]);

  useEffect(() => {
    return () => {
      oldCardTex.dispose();
    };
  }, [oldCardTex]);

  useEffect(() => {
    return () => {
      adaCardTex.dispose();
    };
  }, [adaCardTex]);

  // Animate wax seal pop when stamped
  const sealRef = useRef<THREE.Mesh>(null);
  const sealScale = useRef(0.01);
  const timerRef = useRef(new THREE.Timer());

  useFrame(() => {
    const timer = timerRef.current;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const target = proofStamped ? 1 : 0.001;
    sealScale.current = THREE.MathUtils.lerp(sealScale.current, target, 1 - Math.exp(-10 * dt));
    if (sealRef.current) {
      sealRef.current.scale.setScalar(sealScale.current);
      sealRef.current.visible = proofStamped;
    }
  });

  return (
    <group position={[bx, 0, bz]}>
      {/* Two oiled timber posts */}
      <mesh position={[-0.86, 1.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 2.08, 0.1]} />
        <meshStandardMaterial map={timberMap} roughness={0.76} />
      </mesh>
      <mesh position={[0.86, 1.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 2.08, 0.1]} />
        <meshStandardMaterial map={timberMap} roughness={0.76} />
      </mesh>

      {/* Main oiled timber board frame: bottom edge at 0.8 m, height 1.2 m -> center Y = 1.4 m */}
      <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 1.2, 0.08]} />
        <meshStandardMaterial map={timberMap} roughness={0.74} />
      </mesh>

      {/* Cork / recessed backing panel */}
      <mesh position={[0, 1.4, 0.042]} receiveShadow>
        <planeGeometry args={[1.64, 1.04]} />
        <meshStandardMaterial color="#87735B" roughness={0.94} />
      </mesh>

      {/* Quiet existing card (22 x 30 cm) on left */}
      <mesh position={[-0.48, 1.46, 0.048]} castShadow>
        <planeGeometry args={[0.26, 0.34]} />
        <meshStandardMaterial map={oldCardTex} roughness={0.85} />
      </mesh>
      {/* Brass pin */}
      <mesh position={[-0.48, 1.6, 0.055]}>
        <sphereGeometry args={[0.014, 12, 12]} />
        <meshStandardMaterial color={PALETTE.brushedBrass} metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Ada's posted proof card at eye level (slightly larger 34 x 44 cm so it reads cleanly) */}
      {proofPosted && (
        <group position={[0.24, 1.44, 0.05]}>
          <mesh castShadow>
            <planeGeometry args={[0.36, 0.46]} />
            <meshStandardMaterial map={adaCardTex} roughness={0.82} />
          </mesh>
          {/* Brass fastener pin */}
          <mesh position={[0, 0.2, 0.01]}>
            <sphereGeometry args={[0.016, 12, 12]} />
            <meshStandardMaterial color={PALETTE.brushedBrass} metalness={0.88} roughness={0.22} />
          </mesh>
          {/* Raised 3D brick-red wax disc */}
          <mesh
            ref={sealRef}
            position={[0.095, -0.135, 0.012]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.052, 0.056, 0.016, 24]} />
            <meshStandardMaterial color={PALETTE.brickRed} roughness={0.42} metalness={0.08} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Closed street door & shuttered window architectural motif for perimeter façades.
 */
function FacadeBay({
  position,
  rotationY = 0,
  width,
  height,
  plaster,
  timberMap,
  hasDoor = false,
  hasUpperWindows = false,
  accentTrim = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  width: number;
  height: number;
  plaster: ReturnType<typeof createPlasterTextures>;
  timberMap: THREE.CanvasTexture;
  hasDoor?: boolean;
  hasUpperWindows?: boolean;
  accentTrim?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main plastered wall mass */}
      <mesh position={[0, height / 2, -0.45]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.9]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.025}
          roughnessMap={plaster.roughnessMap}
          roughness={0.9}
          metalness={0.02}
        />
      </mesh>

      {/* Roof parapet coping */}
      <mesh position={[0, height + 0.08, -0.42]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.08, 0.16, 0.98]} />
        <meshStandardMaterial color="#D9CCB4" roughness={0.86} />
      </mesh>

      {/* Subtle brick-red painted trim band on select façades */}
      {accentTrim && (
        <mesh position={[0, height - 0.34, 0.01]}>
          <boxGeometry args={[width - 0.1, 0.12, 0.03]} />
          <meshStandardMaterial color={PALETTE.brickRed} roughness={0.85} />
        </mesh>
      )}

      {/* Closed wooden street door */}
      {hasDoor && (
        <group position={[0, 1.08, 0.02]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.08, 2.16, 0.08]} />
            <meshStandardMaterial map={timberMap} roughness={0.8} />
          </mesh>
          {/* Door surround */}
          <mesh position={[0, 1.12, 0.02]} castShadow>
            <boxGeometry args={[1.24, 0.1, 0.12]} />
            <meshStandardMaterial color={PALETTE.warmCharcoal} roughness={0.85} />
          </mesh>
          {/* Brass handle */}
          <mesh position={[0.38, -0.05, 0.06]}>
            <sphereGeometry args={[0.028, 10, 10]} />
            <meshStandardMaterial color={PALETTE.brushedBrass} metalness={0.82} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Second-storey shaded timber windows */}
      {hasUpperWindows && height >= 5.5 && (
        <>
          {[-width * 0.24, width * 0.24].map((wx, i) => (
            <group key={i} position={[wx, 4.35, 0.02]}>
              <mesh>
                <boxGeometry args={[0.92, 1.25, 0.06]} />
                <meshStandardMaterial color={PALETTE.warmCharcoal} roughness={0.85} />
              </mesh>
              {/* Louvered shutter tint */}
              <mesh position={[0, 0, 0.035]}>
                <planeGeometry args={[0.78, 1.12]} />
                <meshStandardMaterial color={PALETTE.awningBlue} roughness={0.88} />
              </mesh>
              {/* Sill */}
              <mesh position={[0, -0.66, 0.05]} castShadow>
                <boxGeometry args={[1.06, 0.08, 0.14]} />
                <meshStandardMaterial color="#D9CCB4" roughness={0.86} />
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
}

export function Plaza({
  stallFlashCount,
  proofPosted,
  proofStamped,
  findingSummary,
  crownOnAda,
  adaPositionRef,
}: PlazaProps) {
  const concrete = useMemo(() => createConcreteTextures(), []);
  const plaster = useMemo(() => createPlasterTextures(), []);
  const timberMap = useMemo(() => createTimberTexture(), []);

  useEffect(() => {
    return () => {
      concrete.map.dispose();
      concrete.bumpMap.dispose();
      concrete.roughnessMap.dispose();
      plaster.map.dispose();
      plaster.bumpMap.dispose();
      plaster.roughnessMap.dispose();
      timberMap.dispose();
    };
  }, [concrete, plaster, timberMap]);

  const [standX, , standZ] = planToWorld(LANDMARKS.crownStand.x, LANDMARKS.crownStand.y);

  return (
    <group>
      {/* Continuous 20 x 20 m worn concrete ground (+ small margin under south setback) */}
      <mesh
        position={[PLAZA_SIZE / 2, 0, PLAZA_SIZE / 2 + 1.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[PLAZA_SIZE + 2, PLAZA_SIZE + 4.4]} />
        <meshStandardMaterial
          map={concrete.map}
          bumpMap={concrete.bumpMap}
          bumpScale={0.02}
          roughnessMap={concrete.roughnessMap}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* NORTH FAÇADE (planY = 20 -> worldZ = 0), facing South (+Z) */}
      <FacadeBay
        position={[3.5, 0, 0]}
        width={7}
        height={6.2}
        plaster={plaster}
        timberMap={timberMap}
        hasDoor
        hasUpperWindows
      />
      <FacadeBay
        position={[10.5, 0, 0]}
        width={7}
        height={4.4}
        plaster={plaster}
        timberMap={timberMap}
        accentTrim
      />
      <FacadeBay
        position={[17, 0, 0]}
        width={6.2}
        height={6.6}
        plaster={plaster}
        timberMap={timberMap}
        hasUpperWindows
      />

      {/* WEST FAÇADE (planX = 0 -> worldX = 0), facing East (+X) — behind Tunde */}
      <FacadeBay
        position={[0, 0, 4]}
        rotationY={Math.PI / 2}
        width={8}
        height={6.0}
        plaster={plaster}
        timberMap={timberMap}
        hasUpperWindows
      />
      <FacadeBay
        position={[0, 0, 11.5]}
        rotationY={Math.PI / 2}
        width={7}
        height={4.2}
        plaster={plaster}
        timberMap={timberMap}
        hasDoor
        accentTrim
      />
      <FacadeBay
        position={[0, 0, 18.7]}
        rotationY={Math.PI / 2}
        width={7.4}
        height={5.6}
        plaster={plaster}
        timberMap={timberMap}
        hasUpperWindows
      />

      {/* EAST FAÇADE (planX = 20 -> worldX = 20), facing West (-X) — behind the stall */}
      <FacadeBay
        position={[20, 0, 4]}
        rotationY={-Math.PI / 2}
        width={8}
        height={4.6}
        plaster={plaster}
        timberMap={timberMap}
      />
      <FacadeBay
        position={[20, 0, 11.5]}
        rotationY={-Math.PI / 2}
        width={7}
        height={6.4}
        plaster={plaster}
        timberMap={timberMap}
        hasDoor
        hasUpperWindows
        accentTrim
      />
      <FacadeBay
        position={[20, 0, 18.7]}
        rotationY={-Math.PI / 2}
        width={7.4}
        height={4.5}
        plaster={plaster}
        timberMap={timberMap}
      />

      {/* SOUTH FAÇADE set back 2.4 m south of planY = 0 (worldZ = 22.4) for camera clearance behind spawn */}
      <FacadeBay
        position={[5, 0, 22.4]}
        rotationY={Math.PI}
        width={10}
        height={4.2}
        plaster={plaster}
        timberMap={timberMap}
        hasDoor
      />
      <FacadeBay
        position={[15, 0, 22.4]}
        rotationY={Math.PI}
        width={10}
        height={5.6}
        plaster={plaster}
        timberMap={timberMap}
        hasUpperWindows
      />

      {/* Money-changing stall at (16.5, 14) */}
      <MoneyChangingStall stallFlashCount={stallFlashCount} timberMap={timberMap} />

      {/* Notice board at (9, 18.5) */}
      <NoticeBoard
        proofPosted={proofPosted}
        proofStamped={proofStamped}
        findingSummary={findingSummary}
        timberMap={timberMap}
      />

      {/* Plain 0.95 m crown stand at (12, 18) */}
      <group position={[standX, 0, standZ]}>
        {/* Pedestal base */}
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.1, 0.48]} />
          <meshStandardMaterial color={PALETTE.warmCharcoal} roughness={0.82} />
        </mesh>
        {/* Stand column */}
        <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.84, 0.32]} />
          <meshStandardMaterial map={timberMap} roughness={0.76} />
        </mesh>
        {/* Top cap */}
        <mesh position={[0, 0.93, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.05, 0.42]} />
          <meshStandardMaterial color={PALETTE.warmCharcoal} roughness={0.72} />
        </mesh>
      </group>

      {/* Brushed-brass profit crown */}
      <ProfitCrown crownOnAda={crownOnAda} adaPositionRef={adaPositionRef} />
    </group>
  );
}
