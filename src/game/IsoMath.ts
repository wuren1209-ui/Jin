export const TILE_W = 64;
export const TILE_H = 32;

export function gridToIso(gx: number, gy: number): { x: number; y: number } {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2),
  };
}

export function isoToGrid(ix: number, iy: number): { gx: number; gy: number } {
  return {
    gx: (ix / (TILE_W / 2) + iy / (TILE_H / 2)) / 2,
    gy: (iy / (TILE_H / 2) - ix / (TILE_W / 2)) / 2,
  };
}
