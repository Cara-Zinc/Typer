// App shell: Library → Reader → Typer → Habit is the persistent workspace rail.

import { useCallback, useEffect, useRef, useState } from "react";
import { Archive, Award, BookOpen, ChevronDown, ChevronUp, Ellipsis, Moon, Sun, Type } from "lucide-react";
import { NavButton } from "./components/NavButton";
import { LockInBar, LockInDialogs, LockInStartButton } from "./components/LockInControls";
import { ReadingTable } from "./modes/ReadingTable";
import { Typer } from "./modes/Typer";
import { Library } from "./modes/Archiver";
import { Habits } from "./modes/Habits";
import { DeveloperAtlas } from "./modes/DeveloperAtlas";
import { HabitsHelp } from "./modes/habits/HabitsHelp";
import { HabitsProvider } from "./state/HabitsContext";
import { useHabits } from "./state/HabitsContext";
import { InventoryProvider } from "./state/InventoryContext";
import { PetProvider } from "./state/PetContext";
import { RoomLayoutProvider } from "./state/RoomLayoutContext";
import { ThemeProvider, useTheme } from "./state/ThemeContext";
import { LockInProvider, useLockIn } from "./state/LockInContext";
import { ReaderAnnotationsProvider } from "./state/ReaderAnnotationsContext";
import { VaultProvider } from "./state/VaultContext";
import { ActivityProvider } from "./state/ActivityContext";
import { makeStudyLayout } from "./modes/home/furniture/layouts";
import type { ReaderOpenRequest } from "./modes/readers/readerTypes";
// Side-effect imports — these MUST be present to populate the registries.
import "./modes/home/pets";
import "./modes/home/furniture";

type Tab = "library" | "read" | "write" | "habits" | "atlas";

const TAB_LABELS: Record<Tab, string> = {
  library: "Library",
  read: "Reader",
  write: "Typer",
  habits: "Habit",
  atlas: "Atlas",
};

const DEVELOPER_ATLAS_HASH = "#/dev/atlas";
const LAST_TAB_KEY = "triptych.navigation.lastTab";
const PERSISTED_TABS: Tab[] = ["library", "read", "write", "habits"];
const HEADER_COLLAPSED_KEY = "triptych.ui.headerCollapsed";

function isDeveloperAtlasHash(): boolean {
  return typeof window !== "undefined" && window.location.hash === DEVELOPER_ATLAS_HASH;
}

function readLastTab(): Tab {
  if (isDeveloperAtlasHash()) return "atlas";
  try {
    const saved = localStorage.getItem(LAST_TAB_KEY) as Tab | null;
    return saved && PERSISTED_TABS.includes(saved) ? saved : "library";
  } catch {
    return "library";
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <HabitsProvider>
        <ActivityProvider>
          <LockInProvider>
            <AppShell />
          </LockInProvider>
        </ActivityProvider>
      </HabitsProvider>
    </ThemeProvider>
  );
}

function loadHeaderCollapsed(): boolean {
  try {
    return localStorage.getItem(HEADER_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

function AppShell() {
  const { theme, toggle } = useTheme();
  const { tokens, loaded: habitsLoaded } = useHabits();
  const { active: lockInActive, session: lockInSession } = useLockIn();
  const [activeTab, setActiveTab] = useState<Tab>(readLastTab);
  const [showAtlasNav, setShowAtlasNav] = useState(() => import.meta.env.DEV || isDeveloperAtlasHash());
  const [headerCollapsed, setHeaderCollapsed] = useState<boolean>(loadHeaderCollapsed);
  const [pendingOpenRequest, setPendingOpenRequest] = useState<ReaderOpenRequest | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const preferredLockTarget = activeTab === "write" ? "write" : "read";

  useEffect(() => {
    if (!lockInSession) return;
    if (activeTab !== lockInSession.target) {
      setActiveTab(lockInSession.target);
    }
  }, [activeTab, lockInSession]);

  useEffect(() => {
    if (lockInActive || !PERSISTED_TABS.includes(activeTab)) return;
    try {
      localStorage.setItem(LAST_TAB_KEY, activeTab);
    } catch {
      /* localStorage can be unavailable in hardened webviews. */
    }
  }, [activeTab, lockInActive]);

  useEffect(() => {
    if (!moreOpen) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event instanceof MouseEvent && moreRef.current?.contains(event.target as Node)) return;
      setMoreOpen(false);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [moreOpen]);

  const toggleHeader = useCallback(() => {
    if (lockInActive) return;
    setHeaderCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HEADER_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [lockInActive]);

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
      if (lockInActive) return;
      if (isDeveloperAtlasHash()) {
        setShowAtlasNav(true);
        setActiveTab("atlas");
      }
    }
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [lockInActive]);

  const requestOpenInReader = useCallback((request: ReaderOpenRequest) => {
    if (lockInActive) return;
    setPendingOpenRequest(request);
    setActiveTab("read");
  }, [lockInActive]);

  const consumePendingOpenRequest = useCallback(() => {
    setPendingOpenRequest(null);
  }, []);

  const selectTab = useCallback((target: Exclude<Tab, "atlas">) => {
    if (lockInActive) return;
    if (isDeveloperAtlasHash()) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
    setActiveTab(target);
  }, [lockInActive]);

  const openDeveloperAtlas = useCallback(() => {
    if (lockInActive) return;
    setShowAtlasNav(true);
    setActiveTab("atlas");
    if (window.location.hash !== DEVELOPER_ATLAS_HASH) {
      window.location.hash = DEVELOPER_ATLAS_HASH;
    }
  }, [lockInActive]);

  return (
    <div
      className={`${theme === "dark" ? "dark" : ""} ${lockInActive ? "lock-in-active" : ""} h-full bg-white text-black dark:bg-black dark:text-white font-sans flex flex-col`}
    >
      {lockInActive ? (
        <LockInBar />
      ) : headerCollapsed ? (
        <header className="flex items-center justify-between gap-4 px-4 py-1 border-b border-black/30 dark:border-white/30 shrink-0">
          <span className="font-mono text-xs"><span className="font-serif font-bold">Triptych</span> / {TAB_LABELS[activeTab]}</span>
          <div className="flex items-center gap-2">
            {(activeTab === "read" || activeTab === "write") && <LockInStartButton target={preferredLockTarget} />}
            <button type="button" onClick={toggleHeader} className="app-icon-action" title="Expand top bar" aria-label="Expand top bar" aria-expanded={false}>
              <ChevronDown size={16} />
            </button>
            <button type="button" onClick={toggle} className="app-icon-action" title="Toggle theme" aria-label="Toggle theme">
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>
      ) : (
        <header className="app-header flex items-center p-4 border-b border-black dark:border-white shrink-0">
          <div className="app-brand font-serif text-2xl font-bold tracking-tighter uppercase">Triptych</div>
          <nav className="app-nav flex min-w-0" aria-label="Primary workflow">
            <NavButton icon={<Archive size={18} />} label="Library" isActive={activeTab === "library"} onClick={() => selectTab("library")} />
            <NavButton icon={<BookOpen size={18} />} label="Reader" isActive={activeTab === "read"} onClick={() => selectTab("read")} />
            <NavButton icon={<Type size={18} />} label="Typer" isActive={activeTab === "write"} onClick={() => selectTab("write")} />
            <NavButton icon={<Award size={18} />} label="Habit" isActive={activeTab === "habits"} onClick={() => selectTab("habits")} />
          </nav>
          <div className="app-actions flex items-center">
            <button type="button" onClick={toggleHeader} className="app-icon-action" title="Collapse top bar" aria-label="Collapse top bar" aria-expanded={true}>
              <ChevronUp size={16} />
            </button>
            {(activeTab === "read" || activeTab === "write") && (
              <LockInStartButton target={preferredLockTarget} />
            )}
            <div className="app-token-balance" aria-label={`${habitsLoaded ? tokens : "Loading"} tokens`}>
              <span>{habitsLoaded ? tokens : "—"}</span>
              <span className="app-token-label">tokens</span>
            </div>
            <div className="app-more" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((open) => !open)}
                className="app-icon-action"
                title="More"
                aria-label="More"
                aria-expanded={moreOpen}
              >
                <Ellipsis size={18} />
              </button>
              {moreOpen && (
                <div className="app-more-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { toggle(); setMoreOpen(false); }}>
                    {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                    <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setHelpOpen(true); setMoreOpen(false); }}>
                    <span className="app-menu-glyph">?</span>
                    <span>Help &amp; data</span>
                  </button>
                  {showAtlasNav && (
                    <button type="button" role="menuitem" onClick={() => { openDeveloperAtlas(); setMoreOpen(false); }}>
                      <span className="app-menu-glyph">#</span>
                      <span>Developer atlas</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
      )}

      {/* All tabs stay mounted (display:hidden when inactive) so their state
          survives tab switches — same pattern as upstream. PetProvider and
          RoomLayoutProvider wraps the whole area so Habits Room keeps one
          source of truth while other workspaces remain hidden. */}
      <InventoryProvider>
          <PetProvider>
            <RoomLayoutProvider initialLayout={makeStudyLayout()}>
              <ReaderAnnotationsProvider>
                <VaultProvider>
                <main className="grow flex flex-col relative overflow-hidden">
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "library" ? "" : "hidden"}`}>
                    <Library onOpenFile={requestOpenInReader} />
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
                  <div className={`grow flex flex-col min-h-0 ${activeTab === "habits"  ? "" : "hidden"}`}>
                    <Habits isActive={activeTab === "habits" && !lockInActive} />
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
      <LockInDialogs />
      {helpOpen && <HabitsHelp onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
