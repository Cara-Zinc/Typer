// RoomEditor.tsx — Furnish mode: grid-snapped drag-to-move + furniture catalog drawer.
//
// The study canvas uses a standardized grid where every furniture item occupies
// an integer footprint (cols × rows) and items cannot overlap. Grid lines stay
// hidden at rest and appear automatically while dragging a piece.

import { useEffect, useMemo, useState } from "react";
import { Trash2, RotateCcw } from "lucide-react";
import { Room } from "./Room";
import { useRoomLayout } from "../../state/RoomLayoutContext";
import {
  GRID_COLS,
  GRID_ROWS,
  allFurniture,
  findFirstFreeSlot,
  furnitureByCategory,
  getFurniture,
  gridToPixels,
  makeStudyLayout,
} from "./furniture";
import type { FurnitureCategory, FurnitureState } from "./furniture/types";
import type { PetMood } from "./pets";

type Props = {
  state: FurnitureState;
  dark: boolean;
  accent: string | null;
  pet: {
    kindId: string;
    mood: PetMood;
    hunger: number;
    x: number;
    y: number;
    size: number;
  } | null;
};

const CATEGORY_ORDER: FurnitureCategory[] = [
  "surface", "seating", "storage", "lighting", "window", "decor", "rug",
];

export function RoomEditor({ state, dark, accent, pet }: Props) {
  const { layout, setLayout, moveItem, addItem, removeItem } = useRoomLayout();
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function onAdd(kindId: string) {
    const kind = getFurniture(kindId);
    if (!kind) return;
    const slot = findFirstFreeSlot(layout.items, kind);
    if (!slot) {
      setNotice(
        `No free space for ${kind.name} (${kind.gridSize.cols}×${kind.gridSize.rows})`,
      );
      return;
    }
    const id = `f-${kindId}-${Date.now().toString(36).slice(-4)}`;
    const pos = gridToPixels(slot.col, slot.row);
    void addItem({ id, kindId, x: pos.x, y: pos.y });
    setSelected(id);
    setNotice(null);
  }

  function onRemoveSelected() {
    if (!selected) return;
    void removeItem(selected);
    setSelected(null);
  }

  const grouped = useMemo(
    () =>
      CATEGORY_ORDER
        .map((cat) => [cat, furnitureByCategory(cat)] as const)
        .filter(([, items]) => items.length),
    [],
  );

  const selectedKind = useMemo(() => {
    if (!selected) return null;
    const found = layout.items.find((it) => it.id === selected);
    return found ? getFurniture(found.kindId) ?? null : null;
  }, [layout.items, selected]);

  return (
    <div className="grow flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-stretch border-b border-black dark:border-white font-mono uppercase tracking-widest text-[10px]">
        <div className="px-5 py-2.5 border-r border-black dark:border-white bg-black text-white dark:bg-white dark:text-black whitespace-nowrap shrink-0">
          ◇ Furnish
        </div>
        <div className="px-4 py-2.5 border-r border-black dark:border-white opacity-70 whitespace-nowrap truncate">
          {notice
            ? notice
            : selectedKind
              ? `${selectedKind.name} · ${selectedKind.gridSize.cols}×${selectedKind.gridSize.rows} cells · drag to place`
              : `Drag to move (${GRID_COLS}×${GRID_ROWS} grid shows while dragging · no overlap)`}
        </div>
        <div className="grow" />
        <button
          type="button"
          onClick={onRemoveSelected}
          disabled={!selected}
          className="border-l border-black dark:border-white px-5 py-2.5 flex items-center gap-2 whitespace-nowrap shrink-0 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-current dark:disabled:hover:bg-transparent dark:disabled:hover:text-current transition-colors cursor-pointer"
        >
          <Trash2 size={12} /> Remove
        </button>
        <button
          type="button"
          onClick={() => {
            void setLayout(makeStudyLayout());
            setSelected(null);
            setNotice(null);
          }}
          className="border-l border-black dark:border-white px-5 py-2.5 flex items-center gap-2 whitespace-nowrap shrink-0 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer"
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>

      <div className="grow grid grid-cols-[1fr_280px] min-h-0">
        {/* Stage — grid lines stay hidden until an item is actively dragged */}
        <div className="flex items-center justify-center p-4 overflow-auto">
          <Room
            layout={layout}
            state={state}
            dark={dark}
            accent={accent}
            pet={pet}
            editable
            selectedId={selected}
            onSelect={setSelected}
            onMove={(id, x, y) => void moveItem(id, x, y)}
            onBlockedDrop={(name) => setNotice(`${name} cannot overlap another item`)}
          />
        </div>

        {/* Catalog drawer */}
        <aside className="border-l border-black dark:border-white overflow-auto">
          <div className="px-4 py-3 border-b border-black dark:border-white font-mono uppercase tracking-widest text-[10px] flex justify-between">
            <span>◇ Catalog</span>
            <span className="opacity-55">{allFurniture().length} items</span>
          </div>
          {grouped.map(([cat, items]) => (
            <section key={cat} className="border-b border-black dark:border-white">
              <div className="px-4 py-2.5 font-mono uppercase tracking-widest text-[9px] opacity-55">
                {cat}
              </div>
              <div className="grid grid-cols-2">
                {items.map((it, i) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onAdd(it.id)}
                    className={[
                      "flex items-center gap-2.5 px-3 py-2.5 text-left cursor-pointer",
                      "border-t border-black dark:border-white",
                      i % 2 === 0 ? "border-r border-black dark:border-white" : "",
                      "hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors",
                    ].join(" ")}
                  >
                    <div className="w-9 h-9 shrink-0">
                      {it.render({ dark, accent, state })}
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-serif font-semibold text-[13px] leading-tight">
                        {it.name}
                      </span>
                      <span className="font-mono uppercase tracking-widest text-[9px] opacity-70 tabular-nums">
                        {it.gridSize.cols}×{it.gridSize.rows} · {it.price ? `◇ ${it.price}` : "free"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
          <div className="p-4 border-t border-black dark:border-white font-serif italic text-[12px] leading-relaxed">
            <div className="font-mono not-italic uppercase tracking-widest text-[9px] opacity-55 mb-1">
              For designers
            </div>
            New furniture appears here automatically. See{" "}
            <span className="font-mono text-[11px] not-italic">
              src/modes/home/furniture/items.tsx
            </span>{" "}
            — call <span className="font-mono text-[11px] not-italic">registerFurniture(…)</span>.
          </div>
        </aside>
      </div>
    </div>
  );
}
