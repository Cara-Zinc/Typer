// index.ts — Furniture barrel. Side-effect imports populate the registry.

import "./items";

export {
  registerFurniture,
  getFurniture,
  allFurniture,
  furnitureByCategory,
} from "./registry";
export type {
  FurnitureKind,
  FurnitureCategory,
  FurnitureAnchor,
  FurnitureState,
  FurnitureRenderProps,
  DayPhase,
  GridSize,
} from "./types";
export {
  makeStudyLayout,
  makeMinimalStudyLayout,
  makeLibraryLayout,
  makeGarretLayout,
} from "./layouts";
export {
  GRID_CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  FLOOR_ROW,
  gridToPixels,
  pixelsToGrid,
  getItemGridRect,
  canPlaceAt,
  getOverlappingItemIds,
  findFirstFreeSlot,
  normalizeRoomLayout,
  type GridRect,
} from "./grid";
