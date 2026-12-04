import * as THREE from "three";

/**
 * Art-direction palette (sRGB hex targets from docs/town/ART-DIRECTION.md).
 */
export const PALETTE = {
  limewashCream: "#F4E7CF",
  wornConcrete: "#A69D8E",
  awningBlue: "#33586A",
  brickRed: "#AC392C",
  brushedBrass: "#B9904F",
  warmCharcoal: "#211D19",
  sunWarm: "#FFF0DA",
  timberDark: "#4B382A",
  timberMid: "#6D513B",
} as const;

/**
 * Plaza dimensions in metres (20 x 20 m courtyard).
 * Plan coordinates: (0,0) = inside southwest corner; X increases east, Y increases north.
 * Three.js world coordinates: X = east (planX), Y = up (elevation), Z = south (20 - planY).
 */
export const PLAZA_SIZE = 20;

export function planToWorld(planX: number, planY: number, elevation = 0): [number, number, number] {
  return [planX, elevation, PLAZA_SIZE - planY];
}

export function planToVec3(planX: number, planY: number, elevation = 0): THREE.Vector3 {
  return new THREE.Vector3(planX, elevation, PLAZA_SIZE - planY);
}

export function worldToPlan(worldX: number, worldZ: number): { x: number; y: number } {
  return { x: worldX, y: PLAZA_SIZE - worldZ };
}

/**
 * Landmarks from docs/town/ART-DIRECTION.md (in plan coordinates).
 */
export const LANDMARKS = {
  playerStart: { x: 10, y: 3 },
  adaStart: { x: 11, y: 9 },
  tundePos: { x: 4, y: 10 },
  stallCenter: { x: 16.5, y: 14 },
  adaAtStall: { x: 16.5, y: 11.5 },
  noticeBoardCenter: { x: 9, y: 18.5 },
  adaAtBoard: { x: 9, y: 16 },
  crownStand: { x: 12, y: 18 },
} as const;

/**
 * Solid prop obstacles in world XZ coordinates for continuous collision avoidance.
 * Keeps the central route >= 2.5 m wide.
 */
export interface Aabb2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const stallWorld = planToWorld(LANDMARKS.stallCenter.x, LANDMARKS.stallCenter.y);
const boardWorld = planToWorld(LANDMARKS.noticeBoardCenter.x, LANDMARKS.noticeBoardCenter.y);
const standWorld = planToWorld(LANDMARKS.crownStand.x, LANDMARKS.crownStand.y);
const tundeWorld = planToWorld(LANDMARKS.tundePos.x, LANDMARKS.tundePos.y);

export const PROP_COLLIDERS: Aabb2D[] = [
  // Money-changing stall: 2.8m wide x 1.8m deep
  {
    minX: stallWorld[0] - 1.55,
    maxX: stallWorld[0] + 1.55,
    minZ: stallWorld[2] - 1.05,
    maxZ: stallWorld[2] + 1.05,
  },
  // Notice board: 1.8m wide x 0.5m deep
  {
    minX: boardWorld[0] - 1.05,
    maxX: boardWorld[0] + 1.05,
    minZ: boardWorld[2] - 0.45,
    maxZ: boardWorld[2] + 0.45,
  },
  // Crown stand: 0.6m x 0.6m
  {
    minX: standWorld[0] - 0.45,
    maxX: standWorld[0] + 0.45,
    minZ: standWorld[2] - 0.45,
    maxZ: standWorld[2] + 0.45,
  },
  // Tunde personal space
  {
    minX: tundeWorld[0] - 0.5,
    maxX: tundeWorld[0] + 0.5,
    minZ: tundeWorld[2] - 0.5,
    maxZ: tundeWorld[2] + 0.5,
  },
];

/**
 * Sun direction: 55 deg elevation, azimuth 110 deg clockwise from north (-Z).
 * Shadows fall west-northwest.
 */
export function getSunPosition(distance = 32): [number, number, number] {
  const elev = THREE.MathUtils.degToRad(55);
  const azim = THREE.MathUtils.degToRad(110);
  const horiz = Math.cos(elev) * distance;
  const x = Math.sin(azim) * horiz; // +East
  const y = Math.sin(elev) * distance; // +Up
  const z = -Math.cos(azim) * horiz; // -North (+South when azim > 90)
  return [PLAZA_SIZE / 2 + x, y, PLAZA_SIZE / 2 + z];
}
