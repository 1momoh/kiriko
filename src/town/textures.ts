import * as THREE from "three";
import { PALETTE } from "./coords";

/**
 * Deterministic PRNG so procedural PBR textures are consistent across loads.
 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function configureTexture(tex: THREE.CanvasTexture, repeatX: number, repeatY: number, isColor: boolean) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Worn concrete courtyard slabs (#A69D8E base) with aggregate grain,
 * subtle slab expansion joints, and pedestrian scuffing.
 */
export function createConcreteTextures(): PbrTextureSet {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;

  cCtx.fillStyle = PALETTE.wornConcrete;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "#d8d8d8"; // matte worn concrete (~0.85 roughness)
  rCtx.fillRect(0, 0, size, size);

  const rand = mulberry32(4211);

  // Subtle tonal patches (sun-baked concrete wear)
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 58;
    const light = rand() > 0.5;
    cCtx.fillStyle = light ? "rgba(210, 200, 184, 0.06)" : "rgba(92, 84, 72, 0.06)";
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    rCtx.fillStyle = light ? "rgba(240, 240, 240, 0.08)" : "rgba(180, 180, 180, 0.08)";
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine mineral aggregate pores and speckles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.2;
    const v = rand();
    cCtx.fillStyle = v > 0.55 ? "rgba(232, 224, 210, 0.14)" : "rgba(68, 62, 54, 0.16)";
    cCtx.fillRect(x, y, s, s);

    const bVal = v > 0.5 ? 148 : 104;
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, s, s);
  }

  // Subtle concrete paving slab joints (2x2 slabs per tile)
  const joints = [0, size / 2];
  for (const j of joints) {
    cCtx.fillStyle = "rgba(62, 56, 48, 0.32)";
    cCtx.fillRect(j, 0, 3, size);
    cCtx.fillRect(0, j, size, 3);

    bCtx.fillStyle = "#3c3c3c";
    bCtx.fillRect(j, 0, 3, size);
    bCtx.fillRect(0, j, size, 3);

    rCtx.fillStyle = "#f2f2f2";
    rCtx.fillRect(j, 0, 4, size);
    rCtx.fillRect(0, j, size, 4);
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(colorCanvas), 5, 5, true),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), 5, 5, false),
    roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), 5, 5, false),
  };
}

/**
 * Painted limewash cream plaster (#F4E7CF) with subtle trowel texture
 * and warm base wear near the bottom edge.
 */
export function createPlasterTextures(): PbrTextureSet {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;

  cCtx.fillStyle = PALETTE.limewashCream;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "#e2e2e2"; // matte limewash (~0.88 roughness)
  rCtx.fillRect(0, 0, size, size);

  const rand = mulberry32(9031);

  // Broad limewash brush / trowel variation
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 24 + rand() * 72;
    const h = 14 + rand() * 44;
    const light = rand() > 0.48;
    cCtx.fillStyle = light ? "rgba(255, 248, 232, 0.1)" : "rgba(186, 166, 134, 0.08)";
    cCtx.fillRect(x, y, w, h);

    const bVal = light ? 138 : 118;
    bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.35)`;
    bCtx.fillRect(x, y, w, h);
  }

  // Fine plaster grain
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 1.8;
    cCtx.fillStyle = rand() > 0.5 ? "rgba(255, 250, 240, 0.08)" : "rgba(140, 124, 98, 0.09)";
    cCtx.fillRect(x, y, s, s);
  }

  // Subtle base wear gradient near the bottom of the wall
  const baseGrad = cCtx.createLinearGradient(0, size * 0.72, 0, size);
  baseGrad.addColorStop(0, "rgba(128, 114, 92, 0)");
  baseGrad.addColorStop(1, "rgba(116, 102, 82, 0.28)");
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, size * 0.72, size, size * 0.28);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 8;

  return { map, bumpMap, roughnessMap };
}

/**
 * Faded awning-blue canvas (#33586A) with woven cloth grain and stitched hem.
 */
export function createAwningCanvasTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PALETTE.awningBlue;
  ctx.fillRect(0, 0, size, size);

  // Subtle sun-faded vertical canvas panels
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
    ctx.fillRect(i * (size / 8), 0, size / 8, size);
    // Seam line
    ctx.strokeStyle = "rgba(20, 34, 42, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i * (size / 8), 0);
    ctx.lineTo(i * (size / 8), size);
    ctx.stroke();
  }

  // Fine cloth weave
  const rand = mulberry32(3104);
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  // Stitched hem along the front edge
  ctx.strokeStyle = "rgba(244, 231, 207, 0.45)";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(0, size - 16);
  ctx.lineTo(size, size - 16);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Painted cream fascia sign: "Money changing stall" in charcoal lettering.
 */
export function createStallFasciaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PALETTE.limewashCream;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle painted border
  ctx.strokeStyle = PALETTE.warmCharcoal;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  // Charcoal lettering
  ctx.fillStyle = PALETTE.warmCharcoal;
  ctx.font = "700 72px Inter, system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Money changing stall", canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Oiled timber grain texture for counter, board frame, and doors.
 */
export function createTimberTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PALETTE.timberDark;
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(7712);
  for (let y = 0; y < size; y += 2) {
    const alpha = 0.04 + rand() * 0.09;
    ctx.fillStyle = rand() > 0.5 ? `rgba(128, 94, 62, ${alpha})` : `rgba(28, 19, 13, ${alpha})`;
    ctx.fillRect(0, y, size, 2 + rand() * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Notice board proof card texture (cream paper, charcoal text, optional brick-red wax stamp).
 */
export function createProofCardTexture(options: {
  title: string;
  bodyLines: string[];
  stamped: boolean;
  stampLabel?: string;
}): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PALETTE.limewashCream;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper border
  ctx.strokeStyle = "rgba(33, 29, 25, 0.22)";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Header
  ctx.fillStyle = PALETTE.warmCharcoal;
  ctx.font = "700 44px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(options.title, 36, 86);

  ctx.fillStyle = "rgba(33, 29, 25, 0.25)";
  ctx.fillRect(36, 110, canvas.width - 72, 3);

  // Body lines
  ctx.fillStyle = PALETTE.warmCharcoal;
  ctx.font = "500 28px Inter, system-ui, sans-serif";
  let y = 166;
  for (const line of options.bodyLines) {
    ctx.fillText(line, 36, y);
    y += 46;
  }

  // Brick-red wax seal disc
  if (options.stamped) {
    const cx = canvas.width - 118;
    const cy = canvas.height - 122;
    ctx.fillStyle = PALETTE.brickRed;
    ctx.beginPath();
    ctx.arc(cx, cy, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#8C2A20";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = PALETTE.limewashCream;
    ctx.font = "700 22px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(options.stampLabel ?? "CHECKED", cx, cy);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
