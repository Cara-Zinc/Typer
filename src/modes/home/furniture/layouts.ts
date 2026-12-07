// layouts.ts — Canonical default room layouts. Used as initial fallback
// in RoomLayoutProvider and by the "Reset" button in Furnish mode.

import type { RoomLayout } from "../../../state/RoomLayoutContext";
import { FLOOR_ROW, GRID_CELL_SIZE, GRID_COLS, GRID_ROWS, gridToPixels } from "./grid";

const ROOM_W = GRID_COLS * GRID_CELL_SIZE; // 1120
const ROOM_H = GRID_ROWS * GRID_CELL_SIZE; // 560
const FLOOR_Y = FLOOR_ROW * GRID_CELL_SIZE; // 440

export const ROOM_DIMENSIONS = {
  width: ROOM_W,
  height: ROOM_H,
  floorY: FLOOR_Y,
  cellSize: GRID_CELL_SIZE,
  cols: GRID_COLS,
  rows: GRID_ROWS,
  floorRow: FLOOR_ROW,
};

const at = (col: number, row: number) => gridToPixels(col, row);

export function makeStudyLayout(): RoomLayout {
  return {
    items: [
      { id: "w-window",   kindId: "window",    ...at(1, 1) },
      { id: "w-picture",  kindId: "picture",   ...at(6, 2) },
      { id: "w-calendar", kindId: "calendar",  ...at(10, 2) },
      { id: "w-clock",    kindId: "clock",     ...at(14, 2) },
      { id: "w-sconce",   kindId: "sconce",    ...at(18, 3) },
      { id: "f-shelf",    kindId: "bookshelf", ...at(3, 5) },
      { id: "f-teacart",  kindId: "teacart",   ...at(6, 8) },
      { id: "f-desk",     kindId: "desk",      ...at(9, 8) },
      { id: "f-chair",    kindId: "chair",     ...at(14, 7) },
      { id: "f-plant",    kindId: "plant",     ...at(17, 8) },
      { id: "f-stack",    kindId: "stack",     ...at(19, 9) },
      { id: "f-fire",     kindId: "fireplace", ...at(23, 6) },
      { id: "f-rug",      kindId: "rug",       ...at(9, FLOOR_ROW) },
      { id: "f-bed",      kindId: "petbed",    ...at(19, FLOOR_ROW) },
    ],
  };
}

export function makeMinimalStudyLayout(): RoomLayout {
  return {
    items: [
      { id: "w-window", kindId: "window",    ...at(2, 2) },
      { id: "w-clock",  kindId: "clock",     ...at(13, 2) },
      { id: "f-lamp",   kindId: "floorlamp", ...at(6, 5) },
      { id: "f-desk",   kindId: "desk",      ...at(9, 8) },
      { id: "f-chair",  kindId: "chair",     ...at(15, 7) },
      { id: "f-plant",  kindId: "plant",     ...at(19, 8) },
      { id: "f-bed",    kindId: "petbed",    ...at(22, FLOOR_ROW) },
    ],
  };
}

export function makeLibraryLayout(): RoomLayout {
  return {
    items: [
      { id: "f-s1",      kindId: "bookshelf", ...at(1, 5) },
      { id: "f-s2",      kindId: "bookshelf", ...at(4, 5) },
      { id: "f-s3",      kindId: "bookshelf", ...at(7, 5) },
      { id: "f-s4",      kindId: "bookshelf", ...at(24, 5) },
      { id: "w-clock",   kindId: "clock",     ...at(11, 2) },
      { id: "w-picture", kindId: "picture",   ...at(14, 2) },
      { id: "w-sconce",  kindId: "sconce",    ...at(19, 2) },
      { id: "f-lamp",    kindId: "floorlamp", ...at(11, 5) },
      { id: "f-chair",   kindId: "chair",     ...at(14, 7) },
      { id: "f-stack",   kindId: "stack",     ...at(18, 9) },
      { id: "f-globe",   kindId: "globe",     ...at(21, 8) },
      { id: "f-rug",     kindId: "rug",       ...at(12, FLOOR_ROW) },
      { id: "f-bed",     kindId: "petbed",    ...at(19, FLOOR_ROW) },
    ],
  };
}

export function makeGarretLayout(): RoomLayout {
  return {
    items: [
      { id: "w-window", kindId: "window",    ...at(11, 2) },
      { id: "f-lamp",   kindId: "floorlamp", ...at(7, 5) },
      { id: "f-desk",   kindId: "desk",      ...at(9, 8) },
      { id: "f-chair",  kindId: "chair",     ...at(15, 7) },
      { id: "f-stack",  kindId: "stack",     ...at(18, 9) },
      { id: "f-bed",    kindId: "petbed",    ...at(21, FLOOR_ROW) },
    ],
  };
}
