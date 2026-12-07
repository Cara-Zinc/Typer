// grid.ts — Standardized room grid system, footprint math, and non-overlap checks.
//
// The study canvas is divided into uniform square grid cells (GRID_CELL_SIZE px).
// Every furniture item occupies an integer rectangle of cells (cols × rows),
// snaps to cell boundaries, and cannot overlap any other placed item.

import type { PlacedItem, RoomLayout } from "../../../state/RoomLayoutContext";
import { getFurniture } from "./registry";
import type { FurnitureKind, GridSize } from "./types";

export const GRID_CELL_SIZE = 40;
export const GRID_COLS = 28; // 28 × 40 = 1120px
export const GRID_ROWS = 14; // 14 × 40 = 560px
export const FLOOR_ROW = 11; // y = 440px (rows 0..10 wall, rows 11..13 floor strip)

export type GridRect = {
  col: number;
  row: number;
  cols: number;
  rows: number;
};

export function clampGridPosition(
  col: number,
  row: number,
  size: GridSize,
): { col: number; row: number } {
  const maxCol = Math.max(0, GRID_COLS - size.cols);
  const maxRow = Math.max(0, GRID_ROWS - size.rows);
  return {
    col: Math.max(0, Math.min(maxCol, Math.round(col))),
    row: Math.max(0, Math.min(maxRow, Math.round(row))),
  };
}

export function gridToPixels(col: number, row: number): { x: number; y: number } {
  return {
    x: col * GRID_CELL_SIZE,
    y: row * GRID_CELL_SIZE,
  };
}

export function pixelsToGrid(
  x: number,
  y: number,
  size: GridSize,
): { col: number; row: number } {
  return clampGridPosition(x / GRID_CELL_SIZE, y / GRID_CELL_SIZE, size);
}

export function getGridSizeForKind(kindId: string): GridSize {
  const kind = getFurniture(kindId);
  if (!kind) return { cols: 1, rows: 1 };
  return kind.gridSize;
}

export function getItemGridRect(item: Pick<PlacedItem, "kindId" | "x" | "y">): GridRect {
  const size = getGridSizeForKind(item.kindId);
  const { col, row } = pixelsToGrid(item.x, item.y, size);
  return { col, row, cols: size.cols, rows: size.rows };
}

export function rectsOverlap(a: GridRect, b: GridRect): boolean {
  return (
    a.col < b.col + b.cols &&
    a.col + a.cols > b.col &&
    a.row < b.row + b.rows &&
    a.row + a.rows > b.row
  );
}

export function isWithinGrid(rect: GridRect): boolean {
  return (
    rect.col >= 0 &&
    rect.row >= 0 &&
    rect.col + rect.cols <= GRID_COLS &&
    rect.row + rect.rows <= GRID_ROWS
  );
}

export function canPlaceAt(
  items: PlacedItem[],
  ignoreId: string | null,
  col: number,
  row: number,
  size: GridSize,
): boolean {
  const candidate: GridRect = { col, row, cols: size.cols, rows: size.rows };
  if (!isWithinGrid(candidate)) return false;
  for (const other of items) {
    if (ignoreId && other.id === ignoreId) continue;
    const otherRect = getItemGridRect(other);
    if (rectsOverlap(candidate, otherRect)) return false;
  }
  return true;
}

export function getOverlappingItemIds(
  items: PlacedItem[],
  ignoreId: string | null,
  col: number,
  row: number,
  size: GridSize,
): string[] {
  const candidate: GridRect = { col, row, cols: size.cols, rows: size.rows };
  const hits: string[] = [];
  for (const other of items) {
    if (ignoreId && other.id === ignoreId) continue;
    if (rectsOverlap(candidate, getItemGridRect(other))) {
      hits.push(other.id);
    }
  }
  return hits;
}

/**
 * Finds the first unoccupied grid cell position for a furniture piece,
 * preferring anchor-appropriate rows (wall rows for wall items, floor line
 * for standing floor items, floor strip for rugs/pet beds).
 */
export function findFirstFreeSlot(
  items: PlacedItem[],
  kind: FurnitureKind,
  preferred?: { col: number; row: number },
): { col: number; row: number } | null {
  const size = kind.gridSize;
  const maxCol = GRID_COLS - size.cols;
  const maxRow = GRID_ROWS - size.rows;
  if (maxCol < 0 || maxRow < 0) return null;

  // Try preferred spot first if provided.
  if (preferred) {
    const p = clampGridPosition(preferred.col, preferred.row, size);
    if (canPlaceAt(items, null, p.col, p.row, size)) {
      return p;
    }
  }

  // Build ordered row search preference based on furniture anchor/category.
  const rowOrder: number[] = [];
  const pushRow = (r: number) => {
    if (r >= 0 && r <= maxRow && !rowOrder.includes(r)) {
      rowOrder.push(r);
    }
  };

  if (kind.anchor === "wall") {
    for (let r = 1; r <= Math.min(maxRow, FLOOR_ROW - size.rows); r++) pushRow(r);
    for (let r = 0; r <= maxRow; r++) pushRow(r);
  } else if (kind.category === "rug" || kind.id === "petbed") {
    pushRow(FLOOR_ROW);
    for (let r = FLOOR_ROW + 1; r <= maxRow; r++) pushRow(r);
    for (let r = FLOOR_ROW - size.rows; r >= 0; r--) pushRow(r);
  } else {
    // Standing floor furniture prefers resting directly on the floor line.
    pushRow(FLOOR_ROW - size.rows);
    for (let r = FLOOR_ROW - size.rows + 1; r <= maxRow; r++) pushRow(r);
    for (let r = FLOOR_ROW - size.rows - 1; r >= 0; r--) pushRow(r);
  }

  for (const row of rowOrder) {
    for (let col = 0; col <= maxCol; col++) {
      if (canPlaceAt(items, null, col, row, size)) {
        return { col, row };
      }
    }
  }

  return null;
}

/**
 * Snaps every item in a layout to valid grid coordinates and resolves any
 * collisions (e.g. from pre-grid saved layouts) by nudging colliding items
 * into the nearest free cell.
 */
export function normalizeRoomLayout(layout: RoomLayout): RoomLayout {
  const placed: PlacedItem[] = [];
  for (const item of layout.items) {
    const kind = getFurniture(item.kindId);
    if (!kind) continue;
    const snapped = pixelsToGrid(item.x, item.y, kind.gridSize);
    if (canPlaceAt(placed, null, snapped.col, snapped.row, kind.gridSize)) {
      const pos = gridToPixels(snapped.col, snapped.row);
      placed.push({ ...item, x: pos.x, y: pos.y });
      continue;
    }
    const fallback = findFirstFreeSlot(placed, kind, snapped);
    if (fallback) {
      const pos = gridToPixels(fallback.col, fallback.row);
      placed.push({ ...item, x: pos.x, y: pos.y });
    }
  }
  return { items: placed };
}
