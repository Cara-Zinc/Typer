// Room.tsx — Side-view elevation renderer with standardized grid footprints.
//
// Stateless for persistence: takes a layout, an app-state bundle, and renders.
// Every furniture item occupies an integer grid rectangle (cols × rows) and
// snaps to cell boundaries. In Furnish mode (`editable`), grid lines and
// occupied-cell footprints remain hidden at rest and appear ONLY while the
// user is actively dragging a piece of furniture; overlapping drops are
// visually flagged and rejected.

import {
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import type { PlacedItem, RoomLayout } from "../../state/RoomLayoutContext";
import type { FurnitureState } from "./furniture/types";
import { getFurniture } from "./furniture";
import {
  FLOOR_ROW,
  GRID_CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  canPlaceAt,
  getItemGridRect,
  getOverlappingItemIds,
  gridToPixels,
  pixelsToGrid,
} from "./furniture/grid";
import { ROOM_DIMENSIONS } from "./furniture/layouts";
import { PetSprite } from "../../components/PetSprite";
import type { PetMood } from "./pets";

type DragState = {
  id: string;
  kindId: string;
  origCol: number;
  origRow: number;
  col: number;
  row: number;
  cols: number;
  rows: number;
  hasMoved: boolean;
  valid: boolean;
  collidingIds: string[];
};

type Props = {
  layout: RoomLayout;
  state: FurnitureState;
  dark: boolean;
  accent: string | null;
  /** Pet rendered into the corner — fixed position; not part of layout. */
  pet: {
    kindId: string;
    mood: PetMood;
    hunger: number;
    x: number;
    y: number;
    size: number;
    follow?: boolean;
  } | null;
  /** Force-show grid lines even when not dragging (defaults to false). */
  showGrid?: boolean;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  /** Optional callback fired when a drag ends on an overlapping/blocked cell. */
  onBlockedDrop?: (kindName: string) => void;
  /** Free-form overlay (e.g. slanted-ceiling lines in a Garret layout). */
  overlay?: ReactNode;
};

export function Room({
  layout,
  state,
  dark,
  accent,
  pet,
  showGrid = false,
  editable = false,
  selectedId,
  onSelect,
  onMove,
  onBlockedDrop,
  overlay,
}: Props) {
  const { width, height, floorY } = ROOM_DIMENSIONS;
  const roomRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);

  function onItemMouseDown(item: PlacedItem, e: ReactMouseEvent) {
    e.stopPropagation();
    if (!editable) {
      onSelect?.(item.id);
      return;
    }
    if (!onMove) return;
    const kind = getFurniture(item.kindId);
    if (!kind) return;
    const kindName = kind.name;

    e.preventDefault();
    onSelect?.(item.id);

    const rect = getItemGridRect(item);
    const startX = e.clientX;
    const startY = e.clientY;
    const origPixels = gridToPixels(rect.col, rect.row);
    const itemsSnapshot = layout.items;

    const initialDrag: DragState = {
      id: item.id,
      kindId: item.kindId,
      origCol: rect.col,
      origRow: rect.row,
      col: rect.col,
      row: rect.row,
      cols: rect.cols,
      rows: rect.rows,
      hasMoved: false,
      valid: true,
      collidingIds: [],
    };
    dragStateRef.current = initialDrag;

    function onMouseMove(ev: globalThis.MouseEvent) {
      const cur = dragStateRef.current;
      if (!cur) return;

      const rawDx = ev.clientX - startX;
      const rawDy = ev.clientY - startY;
      const movedEnough = cur.hasMoved || Math.hypot(rawDx, rawDy) >= 3;
      if (!movedEnough) return;

      const bounds = roomRef.current?.getBoundingClientRect();
      const scaleX = bounds && bounds.width > 0 ? width / bounds.width : 1;
      const scaleY = bounds && bounds.height > 0 ? height / bounds.height : 1;

      const candidateX = origPixels.x + rawDx * scaleX;
      const candidateY = origPixels.y + rawDy * scaleY;
      const snapped = pixelsToGrid(candidateX, candidateY, {
        cols: cur.cols,
        rows: cur.rows,
      });

      const valid = canPlaceAt(itemsSnapshot, cur.id, snapped.col, snapped.row, {
        cols: cur.cols,
        rows: cur.rows,
      });
      const collidingIds = valid
        ? []
        : getOverlappingItemIds(itemsSnapshot, cur.id, snapped.col, snapped.row, {
            cols: cur.cols,
            rows: cur.rows,
          });

      const next: DragState = {
        ...cur,
        hasMoved: true,
        col: snapped.col,
        row: snapped.row,
        valid,
        collidingIds,
      };
      dragStateRef.current = next;
      setDrag(next);
    }

    function onMouseUp() {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);

      const finalDrag = dragStateRef.current;
      dragStateRef.current = null;
      setDrag(null);

      if (!finalDrag || !finalDrag.hasMoved) return;
      if (!finalDrag.valid) {
        onBlockedDrop?.(kindName);
        return;
      }
      if (finalDrag.col !== finalDrag.origCol || finalDrag.row !== finalDrag.origRow) {
        const pos = gridToPixels(finalDrag.col, finalDrag.row);
        onMove?.(finalDrag.id, pos.x, pos.y);
      }
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }

  const hatch = dark
    ? "repeating-linear-gradient(135deg, transparent 0 11px, rgba(255,255,255,0.10) 11px 12px)"
    : "repeating-linear-gradient(135deg, transparent 0 11px, rgba(0,0,0,0.07) 11px 12px)";

  const isDragging = drag !== null && drag.hasMoved;
  const gridVisible = showGrid || isDragging;
  const collidingSet = new Set(drag?.collidingIds ?? []);

  return (
    <div
      ref={roomRef}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onSelect?.(null);
      }}
      className="relative overflow-hidden bg-white dark:bg-black text-black dark:text-white border border-black dark:border-white select-none"
      style={{ width, height }}
    >
      {/* Floor stripe */}
      <div
        className="absolute left-0 right-0 pointer-events-none"
        style={{ top: floorY, height: height - floorY, backgroundImage: hatch }}
      />
      {/* Floor line */}
      <div
        className="absolute left-0 right-0 h-px bg-black dark:bg-white pointer-events-none"
        style={{ top: floorY }}
      />
      {/* Skirting */}
      <div
        className="absolute left-0 right-0 opacity-40 border-b border-black dark:border-white pointer-events-none"
        style={{ top: floorY - 4, height: 4 }}
      />

      {/* N×M Grid lines + occupied footprints — hidden at rest, shown while dragging */}
      {gridVisible && (
        <svg
          width={width}
          height={height}
          className="absolute inset-0 pointer-events-none z-10"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="furnish-occupied-hatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="currentColor"
                strokeWidth="1"
                strokeOpacity={dark ? 0.22 : 0.16}
              />
            </pattern>
            <pattern
              id="furnish-blocked-hatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke={dark ? "#f87171" : "#dc2626"}
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>

          {/* Grid lines */}
          {Array.from({ length: GRID_COLS + 1 }).map((_, c) => (
            <line
              key={`v${c}`}
              x1={c * GRID_CELL_SIZE}
              y1={0}
              x2={c * GRID_CELL_SIZE}
              y2={height}
              stroke="currentColor"
              strokeWidth="0.75"
              strokeOpacity={dark ? 0.18 : 0.14}
            />
          ))}
          {Array.from({ length: GRID_ROWS + 1 }).map((_, r) => (
            <line
              key={`h${r}`}
              x1={0}
              y1={r * GRID_CELL_SIZE}
              x2={width}
              y2={r * GRID_CELL_SIZE}
              stroke="currentColor"
              strokeWidth={r === FLOOR_ROW ? "1.25" : "0.75"}
              strokeOpacity={r === FLOOR_ROW ? 0.45 : dark ? 0.18 : 0.14}
            />
          ))}

          {/* Occupied footprints of stationary furniture during drag */}
          {isDragging &&
            layout.items.map((item) => {
              if (item.id === drag.id) return null;
              const r = getItemGridRect(item);
              const isColliding = collidingSet.has(item.id);
              return (
                <rect
                  key={`occ-${item.id}`}
                  x={r.col * GRID_CELL_SIZE + 1}
                  y={r.row * GRID_CELL_SIZE + 1}
                  width={r.cols * GRID_CELL_SIZE - 2}
                  height={r.rows * GRID_CELL_SIZE - 2}
                  fill={isColliding ? "url(#furnish-blocked-hatch)" : "url(#furnish-occupied-hatch)"}
                  stroke={isColliding ? (dark ? "#f87171" : "#dc2626") : "currentColor"}
                  strokeWidth={isColliding ? 1.5 : 0.75}
                  strokeOpacity={isColliding ? 0.9 : 0.35}
                />
              );
            })}

          {/* Original cell ghost when dragging away */}
          {isDragging && (drag.col !== drag.origCol || drag.row !== drag.origRow) && (
            <rect
              x={drag.origCol * GRID_CELL_SIZE + 1}
              y={drag.origRow * GRID_CELL_SIZE + 1}
              width={drag.cols * GRID_CELL_SIZE - 2}
              height={drag.rows * GRID_CELL_SIZE - 2}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 4"
              strokeOpacity="0.4"
            />
          )}

          {/* Live target cell footprint preview */}
          {isDragging && (
            <rect
              x={drag.col * GRID_CELL_SIZE + 1}
              y={drag.row * GRID_CELL_SIZE + 1}
              width={drag.cols * GRID_CELL_SIZE - 2}
              height={drag.rows * GRID_CELL_SIZE - 2}
              fill={
                drag.valid
                  ? dark
                    ? "rgba(255,255,255,0.10)"
                    : "rgba(0,0,0,0.06)"
                  : "url(#furnish-blocked-hatch)"
              }
              stroke={drag.valid ? "currentColor" : dark ? "#f87171" : "#dc2626"}
              strokeWidth="2"
              strokeDasharray={drag.valid ? undefined : "5 3"}
            />
          )}
        </svg>
      )}

      {/* Furniture */}
      {layout.items.map((item) => {
        const kind = getFurniture(item.kindId);
        if (!kind) return null;

        const activeDrag = isDragging && drag.id === item.id;
        const rect = activeDrag
          ? { col: drag.col, row: drag.row, cols: drag.cols, rows: drag.rows }
          : getItemGridRect(item);
        const boxX = rect.col * GRID_CELL_SIZE;
        const boxY = rect.row * GRID_CELL_SIZE;
        const boxW = rect.cols * GRID_CELL_SIZE;
        const boxH = rect.rows * GRID_CELL_SIZE;

        const sel = item.id === selectedId;
        const alignFloor = kind.anchor === "floor" && kind.category !== "rug";

        return (
          <div
            key={item.id}
            onMouseDown={(e) => onItemMouseDown(item, e)}
            title={
              editable
                ? `${kind.name} (${kind.gridSize.cols}×${kind.gridSize.rows}) — drag to move`
                : kind.name
            }
            className={[
              "absolute flex justify-center",
              alignFloor ? "items-end" : "items-center",
              editable ? (activeDrag ? "cursor-grabbing z-20" : "cursor-grab") : "cursor-default",
              sel && !isDragging
                ? "outline outline-[1.5px] outline-dashed outline-current outline-offset-2"
                : "",
              activeDrag && !drag.valid ? "opacity-65" : "",
            ].join(" ")}
            style={{
              left: boxX,
              top: boxY,
              width: boxW,
              height: boxH,
            }}
          >
            <div
              className="pointer-events-none flex items-center justify-center"
              style={{
                width: Math.min(kind.size.w, boxW),
                height: Math.min(kind.size.h, boxH),
                transform: item.flipped ? "scaleX(-1)" : undefined,
              }}
            >
              {kind.render({ dark, accent, state })}
            </div>

            {activeDrag && (
              <div
                className={[
                  "pointer-events-none absolute left-0 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider whitespace-nowrap border",
                  drag.row === 0 ? "top-1" : "-top-6",
                  drag.valid
                    ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white"
                    : "bg-red-600 text-white border-red-600 dark:bg-red-500 dark:border-red-500",
                ].join(" ")}
              >
                {drag.valid
                  ? `${drag.cols}×${drag.rows} · (${drag.col},${drag.row})`
                  : "Overlap · Blocked"}
              </div>
            )}
          </div>
        );
      })}

      {/* Pet — rendered last so it draws on top of furniture in its corner */}
      {pet && (
        <div className="absolute z-10 pointer-events-none" style={{ left: pet.x, top: pet.y }}>
          <PetSprite
            kindId={pet.kindId}
            mood={pet.mood}
            hunger={pet.hunger}
            size={pet.size}
            dark={dark}
            color={accent}
            follow={pet.follow ?? false}
          />
        </div>
      )}

      {overlay}
    </div>
  );
}
