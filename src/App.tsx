// App.tsx — Modified to add Home as the first (default) top-level tab.
//
// Diff vs upstream:
//   - 'home' added to the Tab union
//   - <Home /> mounted at the top of the main panel
//   - ThemeProvider replaces the inline theme state — exposes dark to SVG
//     renderers via useTheme() (Tailwind `dark:` variant can't reach SVG fills)
//   - PetProvider + RoomLayoutProvider wrap the main area so pet state
//     and room layout survive tab switches
//   - Reading, writing, magnifier, archive, and habits tabs stay mounted
//
// Side-effect import of "./modes/home/pets" and "./modes/home/furniture"
// populates the registries before first render.

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Type,
  ZoomIn,
  Archive,
  Award,
  Moon,
  Sun,
  Home as HomeIcon,
  LayoutGrid,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { NavButton } from "./components/NavButton";
import { ReadingTable } from "./modes/ReadingTable";
import { Typer } from "./modes/Typer";
import { Magnifier } from "./modes/Magnifier";
import { Archiver } from "./modes/Archiver";
import { Habits } from "./modes/Habits";
import { Home } from "./modes/Home";
import { DeveloperAtlas } from "./modes/DeveloperAtlas";
import { HabitsProvider } from "./state/HabitsContext";
import { InventoryProvider } from "./state/InventoryContext";
import { PetProvider } from "./state/PetContext";
import { RoomLayoutProvider } from "./state/RoomLayoutContext";
import { ThemeProvider, useTheme } from "./state/ThemeContext";
import { ReaderAnnotationsProvider } from "./state/ReaderAnnotationsContext";
import { VaultProvider } from "./state/VaultContext";
import { ActivityProvider } from "./state/ActivityContext";
import { makeStudyLayout } from "./modes/home/furniture/layouts";
import type { ReaderOpenRequest } from "./modes/readers/readerTypes";
// Side-effect imports — these MUST be present to populate the registries.
import "./modes/home/pets";
import "./modes/home/furniture";

type Tab = "home" | "read" | "write" | "edit" | "archive" | "habits" | "atlas";

const TAB_LABELS: Record<Tab, string> = {
  home: "Home",
  read: "Reading Table",
  write: "Typer",
  edit: "Magnifier",
  archive: "Archiver",
  habits: "Habits",
  atlas: "Atlas",
};

const DEVELOPER_ATLAS_HASH = "#/dev/atlas";
const HEADER_COLLAPSED_KEY = "triptych.ui.headerCollapsed";

function isDeveloperAtlasHash(): boolean {
  return typeof window !== "undefined" && window.location.hash === DEVELOPER_ATLAS_HASH;
}

function loadHeaderCollapsed(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(HEADER_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

function AppShell() {
  const { theme, toggle } = useTheme();
  // Home is the default landing tab — onboarding lives there for first-run.
  const [activeTab, setActiveTab] = useState<Tab>(() => isDeveloperAtlasHash() ? "atlas" : "home");
  const [showAtlasNav, setShowAtlasNav] = useState(() => import.meta.env.DEV || isDeveloperAtlasHash());
  const [headerCollapsed, setHeaderCollapsed] = useState<boolean>(loadHeaderCollapsed);
  const [pendingOpenRequest, setPendingOpenRequest] = useState<ReaderOpenRequest | null>(null);

  const toggleHeader = useCallback(() => {
    setHeaderCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HEADER_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleHeader();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleHeader]);

  useEffect(() => {
    function onHashChange() {
      if (isDeveloperAtlasHash()) {
        setShowAtlasNav(true);
        setActiveTab("atlas");
      }
    }
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const requestOpenInReader = useCallback((request: ReaderOpenRequest) => {
    setPendingOpenRequest(request);
    setActiveTab("read");
  }, []);

  const consumePendingOpenRequest = useCallback(() => {
    setPendingOpenRequest(null);
  }, []);

  const navigate = useCallback((target: "read" | "write" | "edit" | "archive" | "habits") => {
    setActiveTab(target);
  }, []);

  const openDeveloperAtlas = useCallback(() => {
    setShowAtlasNav(true);
    setActiveTab("atlas");
    if (window.location.hash !== DEVELOPER_ATLAS_HASH) {
      window.location.hash = DEVELOPER_ATLAS_HASH;
    }
  }, []);

  return (
    <div
      className={`${theme === "dark" ? "dark" : ""} h-full bg-white text-black dark:bg-black dark:text-white font-sans flex flex-col`}
    >
      {headerCollapsed ? (
        <header className="flex items-center justify-between gap-4 px-4 py-1 border-b border-black/30 dark:border-white/30 bg-white dark:bg-black shrink-0">
          <button
            type="button"
            onClick={toggleHeader}
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest opacity-70 hover:opacity-100 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            title="Expand top bar (⌘\)"
          >
            <span className="font-serif font-bold tracking-tight text-xs">Triptych</span>
            <span aria-hidden="true">/</span>
            <span>{TAB_LABELS[activeTab]}</span>
          </button>

          <button
            type="button"
            onClick={toggleHeader}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest border border-black/30 dark:border-white/30 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Expand navigation bar (⌘\)"
            aria-label="Expand top bar"
            aria-expanded={false}
          >
            <ChevronDown size={12} />
            <span>Menu</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggle}
              className="p-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            </button>
          </div>
        </header>
      ) : (
        <header className="flex justify-between items-center gap-4 px-4 py-2.5 border-b border-black dark:border-white shrink-0">
          <div className="font-serif text-xl font-bold tracking-tighter uppercase whitespace-nowrap shrink-0">
            Triptych
          </div>

          <nav
            aria-label="Primary"
            className="flex items-stretch border border-black dark:border-white overflow-x-auto max-w-full min-w-0"
          >
            <NavButton icon={<HomeIcon size={15} />} label="Home" isActive={activeTab === "home"} onClick={() => setActiveTab("home")} />
            <div className="w-px bg-black dark:bg-white shrink-0" />
            <NavButton icon={<BookOpen size={15} />} label="Reading Table" isActive={activeTab === "read"} onClick={() => setActiveTab("read")} />
            <div className="w-px bg-black dark:bg-white shrink-0" />
            <NavButton icon={<Type size={15} />} label="Typer" isActive={activeTab === "write"} onClick={() => setActiveTab("write")} />
            <div className="w-px bg-black dark:bg-white shrink-0" />
            <NavButton icon={<ZoomIn size={15} />} label="Magnifier" isActive={activeTab === "edit"} onClick={() => setActiveTab("edit")} />
            <div className="w-px bg-black dark:bg-white shrink-0" />
            <NavButton icon={<Archive size={15} />} label="Archiver" isActive={activeTab === "archive"} onClick={() => setActiveTab("archive")} />
            <div className="w-px bg-black dark:bg-white shrink-0" />
            <NavButton icon={<Award size={15} />} label="Habits" isActive={activeTab === "habits"} onClick={() => setActiveTab("habits")} />
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            {showAtlasNav && (
              <button
                type="button"
                onClick={openDeveloperAtlas}
                className={`p-1.5 border border-black dark:border-white transition-colors cursor-pointer ${
                  activeTab === "atlas"
                    ? "bg-black text-white dark:bg-white dark:text-black"
                    : "hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                }`}
                title="Developer Atlas"
                aria-label="Developer Atlas"
              >
                <LayoutGrid size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={toggle}
              className="p-1.5 border border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer"
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              onClick={toggleHeader}
              className="p-1.5 border border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer"
              title="Collapse top bar (⌘\)"
              aria-label="Collapse top bar"
              aria-expanded={true}
            >
              <ChevronUp size={15} />
            </button>
          </div>
        </header>
      )}

      {/* All tabs stay mounted (display:hidden when inactive) so their state
          survives tab switches — same pattern as upstream. PetProvider and
          RoomLayoutProvider wrap the whole area so Home, Habits, etc.
          share one source of truth. */}
      <HabitsProvider>
        <ActivityProvider>
        <InventoryProvider>
          <PetProvider>
            <RoomLayoutProvider initialLayout={makeStudyLayout()}>
              <ReaderAnnotationsProvider>
                <VaultProvider>
                <main className="grow flex flex-col relative overflow-hidden">
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "home"    ? "" : "hidden"}`}>
                    <Home onNavigate={navigate} />
                  </div>
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "read"    ? "" : "hidden"}`}>
                    <ReadingTable
                      isActive={activeTab === "read"}
                      pendingOpenRequest={pendingOpenRequest}
                      onPendingConsumed={consumePendingOpenRequest}
                    />
                  </div>
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "write"   ? "" : "hidden"}`}>
                    <Typer />
                  </div>
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "edit"    ? "" : "hidden"}`}>
                    <Magnifier />
                  </div>
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "archive" ? "" : "hidden"}`}>
                    <Archiver onOpenFile={requestOpenInReader} />
                  </div>
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "habits"  ? "" : "hidden"}`}>
                    <Habits />
                  </div>
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "atlas" ? "" : "hidden"}`}>
                    <DeveloperAtlas />
                  </div>
                </main>
                </VaultProvider>
              </ReaderAnnotationsProvider>
            </RoomLayoutProvider>
          </PetProvider>
        </InventoryProvider>
        </ActivityProvider>
      </HabitsProvider>
    </div>
  );
}
