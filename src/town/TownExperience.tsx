import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { LANDMARKS, PALETTE, PLAZA_SIZE, getSunPosition, planToWorld } from "./coords";
import { Plaza } from "./Plaza";
import { Person, type PersonAnimState } from "./Person";
import { PlayerControls } from "./PlayerControls";
import { JudgeView } from "./JudgeView";
import {
  createInitialLoopState,
  getBeatHudCopy,
  loadOperatorTownJob,
  runAdaListCheck,
  type TownLoopState,
} from "./jobLoop";

export interface TownExperienceProps {
  onExitToHome: () => void;
}

const WEBGL_FALLBACK_MESSAGE =
  "The town could not start on this computer. You can still see the job and the receipts below.";

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

class TownErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err: unknown) {
    console.error("[Kiriko Town] 3D view error, switching to judge fallback:", err);
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

/**
 * Loads the bundled 2K Poly Haven Syferfontein HDRI sky and rotates it to match
 * the 110 deg azimuth late-morning sun. Sets environment intensity to 0.45.
 */
function CourtyardEnvironment() {
  const { scene } = useThree();

  useEffect(() => {
    let disposed = false;
    const loader = new RGBELoader();

    loader.load(
      "/town/env/syferfontein_18d_clear_puresky_2k.hdr",
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.mapping = THREE.EquirectangularReflectionMapping;
        scene.background = texture;
        scene.environment = texture;
        scene.environmentIntensity = 0.45;
        // Rotate sky so sun aligns with 110 deg azimuth (east-southeast)
        const skyRotY = THREE.MathUtils.degToRad(-25);
        scene.backgroundRotation.set(0, skyRotY, 0);
        scene.environmentRotation.set(0, skyRotY, 0);
      },
      undefined,
      (err) => {
        console.warn("[Kiriko Town] HDRI sky failed to load, using sunny sky fallback:", err);
        scene.background = new THREE.Color("#C9DDF0");
      },
    );

    return () => {
      disposed = true;
      if (scene.background instanceof THREE.Texture) {
        scene.background.dispose();
      }
      scene.background = null;
      scene.environment = null;
    };
  }, [scene]);

  return null;
}

/**
 * Late-morning Lagos courtyard sun: 55 deg elevation, 110 deg azimuth, #FFF0DA.
 * Shadows fall west-northwest with crisp core and clear shoe/post contact.
 */
function CourtyardLights() {
  const sunPos = useMemo(() => getSunPosition(30), []);
  const targetObj = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(PLAZA_SIZE / 2, 0, PLAZA_SIZE / 2);
    return obj;
  }, []);

  return (
    <>
      <primitive object={targetObj} />
      <directionalLight
        position={sunPos}
        target={targetObj}
        color={PALETTE.sunWarm}
        intensity={2.65}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={4}
        shadow-camera-far={65}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
      />
      {/* Soft warm courtyard bounce so faces in shade retain detail */}
      <hemisphereLight args={["#DCE9F5", "#B8A58B", 0.35]} />
    </>
  );
}

export function TownExperience({ onExitToHome }: TownExperienceProps) {
  const [webglFailed, setWebglFailed] = useState(() => !isWebGLAvailable());
  const [showJudges, setShowJudges] = useState(false);
  const [loop, setLoop] = useState<TownLoopState>(() => createInitialLoopState());
  const [nearAda, setNearAda] = useState(false);

  const adaStartWorld = useMemo(
    () => planToWorld(LANDMARKS.adaStart.x, LANDMARKS.adaStart.y),
    [],
  );
  const tundeWorld = useMemo(
    () => planToWorld(LANDMARKS.tundePos.x, LANDMARKS.tundePos.y),
    [],
  );
  const adaAtStallWorld = useMemo(
    () => planToWorld(LANDMARKS.adaAtStall.x, LANDMARKS.adaAtStall.y),
    [],
  );
  const adaAtBoardWorld = useMemo(
    () => planToWorld(LANDMARKS.adaAtBoard.x, LANDMARKS.adaAtBoard.y),
    [],
  );

  const adaPositionRef = useRef(new THREE.Vector3(...adaStartWorld));

  // Load fresh live operator town-job.json if present
  useEffect(() => {
    let active = true;
    loadOperatorTownJob().then((live) => {
      if (active && live) {
        setLoop((prev) => ({ ...prev, mode: "live", proof: live }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Advance the guided paid loop when the user presses E or clicks the HUD action button
  const advanceBeat = useCallback(() => {
    setLoop((prev) => {
      if (prev.busy) return prev;

      switch (prev.beat) {
        case "approach":
          if (!nearAda) return prev;
          return { ...prev, beat: "pay_once" };

        case "pay_once":
          return { ...prev, beat: "walking_to_stall" };

        case "stall_rejected":
          return { ...prev, beat: "stall_allowed" };

        case "stall_allowed":
          return { ...prev, beat: "walking_to_board" };

        case "work_checked":
          return { ...prev, beat: "proof_posted" };

        case "proof_posted":
          return { ...prev, beat: "paid_out" };

        case "paid_out":
          return { ...prev, beat: "crown_shown" };

        case "crown_shown":
          return { ...prev, beat: "shutoff_prompt" };

        case "shutoff_prompt":
          return {
            ...prev,
            beat: "shutoff_done",
            stallFlashCount: prev.stallFlashCount + 1,
          };

        case "shutoff_done":
          return {
            ...createInitialLoopState(),
            mode: prev.mode,
            proof: prev.proof,
          };

        default:
          return prev;
      }
    });
  }, [nearAda]);

  // Trigger Ada's arrival at stall -> single brief red flash + over-budget beat
  const handleAdaArriveAtStall = useCallback(() => {
    setLoop((prev) => {
      if (prev.beat !== "walking_to_stall") return prev;
      return {
        ...prev,
        beat: "stall_rejected",
        stallFlashCount: prev.stallFlashCount + 1,
      };
    });
  }, []);

  // Trigger Ada's arrival at notice board -> run real small list check + SHA-256
  const handleAdaArriveAtBoard = useCallback(() => {
    setLoop((prev) => {
      if (prev.beat !== "walking_to_board") return prev;
      return { ...prev, busy: true };
    });

    runAdaListCheck().then((result) => {
      setLoop((prev) => ({
        ...prev,
        busy: false,
        beat: "work_checked",
        listCheck: result,
      }));
    });
  }, []);

  // Compute Ada's waypoints, animation state, and lookAt target from current beat
  const adaWaypoints = useMemo<Array<[number, number]> | undefined>(() => {
    if (loop.beat === "walking_to_stall") {
      return [[adaAtStallWorld[0], adaAtStallWorld[2]]];
    }
    if (loop.beat === "walking_to_board") {
      return [
        [13.2, 6.2],
        [adaAtBoardWorld[0], adaAtBoardWorld[2]],
      ];
    }
    if (loop.beat === "approach") {
      // Return smoothly to start if user restarted the walk-through
      return [[adaStartWorld[0], adaStartWorld[2]]];
    }
    return undefined;
  }, [loop.beat, adaAtStallWorld, adaAtBoardWorld, adaStartWorld]);

  const adaAnimState: PersonAnimState = useMemo(() => {
    if (loop.beat === "walking_to_stall" || loop.beat === "walking_to_board") {
      return "walk";
    }
    if (loop.beat === "pay_once" || loop.beat === "paid_out" || loop.beat === "crown_shown") {
      return "talk";
    }
    return "idle";
  }, [loop.beat]);

  const adaLookAt = useMemo<[number, number] | null>(() => {
    if (loop.beat === "stall_rejected" || loop.beat === "stall_allowed") {
      const [sx, , sz] = planToWorld(LANDMARKS.stallCenter.x, LANDMARKS.stallCenter.y);
      return [sx, sz];
    }
    if (loop.beat === "work_checked" || loop.beat === "proof_posted") {
      const [bx, , bz] = planToWorld(LANDMARKS.noticeBoardCenter.x, LANDMARKS.noticeBoardCenter.y);
      return [bx, bz];
    }
    // Otherwise face south toward the player
    return [adaPositionRef.current.x, adaPositionRef.current.z + 3];
  }, [loop.beat]);

  const adaOnArrive = useMemo(() => {
    if (loop.beat === "walking_to_stall") return handleAdaArriveAtStall;
    if (loop.beat === "walking_to_board") return handleAdaArriveAtBoard;
    return undefined;
  }, [loop.beat, handleAdaArriveAtStall, handleAdaArriveAtBoard]);

  // Subtle camera focus assist during stall & board beats so landmarks read clearly
  const cameraFocusPoint = useMemo<[number, number, number] | null>(() => {
    if (loop.beat === "stall_rejected" || loop.beat === "stall_allowed") {
      const [sx, , sz] = planToWorld(LANDMARKS.stallCenter.x, LANDMARKS.stallCenter.y);
      return [sx, 1.5, sz];
    }
    if (loop.beat === "work_checked" || loop.beat === "proof_posted") {
      const [bx, , bz] = planToWorld(LANDMARKS.noticeBoardCenter.x, LANDMARKS.noticeBoardCenter.y);
      return [bx, 1.45, bz];
    }
    if (loop.beat === "paid_out" || loop.beat === "crown_shown") {
      return [adaPositionRef.current.x, 1.65, adaPositionRef.current.z];
    }
    return null;
  }, [loop.beat]);

  const proofPosted =
    loop.beat === "work_checked" ||
    loop.beat === "proof_posted" ||
    loop.beat === "paid_out" ||
    loop.beat === "crown_shown" ||
    loop.beat === "shutoff_prompt" ||
    loop.beat === "shutoff_done";

  const proofStamped =
    loop.beat === "proof_posted" ||
    loop.beat === "paid_out" ||
    loop.beat === "crown_shown" ||
    loop.beat === "shutoff_prompt" ||
    loop.beat === "shutoff_done";

  const crownOnAda =
    loop.beat === "crown_shown" ||
    loop.beat === "shutoff_prompt" ||
    loop.beat === "shutoff_done";

  if (webglFailed || showJudges) {
    return (
      <JudgeView
        fallbackNotice={webglFailed ? WEBGL_FALLBACK_MESSAGE : undefined}
        proof={loop.proof}
        listCheck={loop.listCheck}
        onBackToTown={webglFailed ? undefined : () => setShowJudges(false)}
        onBackToHome={onExitToHome}
      />
    );
  }

  const hud = getBeatHudCopy(loop, nearAda);

  return (
    <div className="town-viewport">
      <TownErrorBoundary onError={() => setWebglFailed(true)}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ fov: 46, near: 0.1, far: 120, position: [10.55, 2.05, 20.6] }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setWebglFailed(true);
            });
          }}
        >
          <CourtyardEnvironment />
          <CourtyardLights />

          <Plaza
            stallFlashCount={loop.stallFlashCount}
            proofPosted={proofPosted}
            proofStamped={proofStamped}
            findingSummary={loop.listCheck?.summary ?? loop.proof.findingSummary}
            crownOnAda={crownOnAda}
            adaPositionRef={adaPositionRef}
          />

          {/* Ada: female-adult-08, waits in open sun at (11, 9) */}
          <Person
            modelUrl="/town/characters/ada.glb"
            gender="f"
            initialPosition={adaStartWorld}
            initialYaw={0}
            animState={adaAnimState}
            waypoints={adaWaypoints}
            onArrive={adaOnArrive}
            lookAtTarget={adaLookAt}
            positionRef={adaPositionRef}
          />

          {/* Tunde: male-adult-07, idles at west façade (4, 10) facing courtyard */}
          <Person
            modelUrl="/town/characters/tunde.glb"
            gender="m"
            initialPosition={tundeWorld}
            initialYaw={Math.PI * 0.42}
            animState="idle"
          />

          {/* Player: male-adult-03, third-person controls starting at (10, 3) */}
          <PlayerControls
            adaPositionRef={adaPositionRef}
            onNearAdaChange={setNearAda}
            onInteractKey={advanceBeat}
            cameraFocusPoint={cameraFocusPoint}
          />

          <EffectComposer multisampling={4}>
            <N8AO aoRadius={0.3} intensity={0.25} distanceFalloff={0.8} />
            <Bloom intensity={0.12} luminanceThreshold={1.0} mipmapBlur />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        </Canvas>
      </TownErrorBoundary>

      {/* HUD composited cleanly AFTER scene effects */}
      <div className="town-hud" aria-live="polite">
        <div className="town-hud__top">
          <div className="town-hud__brand">
            <button
              type="button"
              className="town-hud__home-btn"
              onClick={onExitToHome}
              title="Back to main page"
            >
              <img src="/wordmark.svg" alt="Kiriko" width={104} height={26} />
            </button>
            <span className="town-hud__mode">
              {loop.mode === "live" ? "Live town run." : "Practice replay."}
            </span>
          </div>

          <button
            type="button"
            className="town-hud__judges-btn"
            onClick={() => setShowJudges(true)}
          >
            For judges
          </button>
        </div>

        <div className="town-hud__bottom">
          <div
            className={`town-hud__panel ${hud.isAlert ? "town-hud__panel--alert" : ""}`}
            role="status"
          >
            <div className="town-hud__copy">
              <p className={hud.isResult ? "town-hud__result" : "town-hud__prompt"}>
                {hud.headline}
              </p>
              {hud.subline && <p className="town-hud__subline">{hud.subline}</p>}
            </div>

            {hud.actionLabel && (
              <button
                type="button"
                className="town-hud__action-btn"
                onClick={advanceBeat}
                disabled={loop.busy}
              >
                {hud.actionLabel}
              </button>
            )}
          </div>
          <p className="town-hud__controls-hint">
            Move with the arrow keys or W A S D · Drag mouse to look · Press E to interact
          </p>
        </div>
      </div>
    </div>
  );
}
