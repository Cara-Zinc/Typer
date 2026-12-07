import { useCallback, useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { readDir, exists, mkdir, writeTextFile } from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Folder,
  FolderOpen,
  FileText,
  ChevronRight,
  ChevronDown,
  Clock,
  Scissors,
  X,
} from "lucide-react";
import { classifyPath } from "./readers/formats";
import type { ReaderOpenRequest } from "./readers/readerTypes";
import { useVault } from "../state/VaultContext";
import { Magnifier } from "./Magnifier";

type TreeNode = {
  name: string;
  path: string;
  type: "directory" | "file";
  children?: TreeNode[]; // undefined = not yet loaded
  expanded: boolean;
  loading: boolean;
};

const EBOOK_EXTS = new Set(["epub", "pdf", "mobi", "azw3", "txt", "md"]);
// VAULT_PREF_KEY moved to VaultContext (kept its old name so existing
// installs auto-restore). History stays local to Archiver since it owns
// the picker UX.
const VAULT_HISTORY_KEY = "triptych.archiver.vaultHistory";
const VAULT_HISTORY_MAX = 3;

function readHistory(): string[] {
  try {
    const raw = localStorage.getItem(VAULT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is string => typeof p === "string").slice(0, VAULT_HISTORY_MAX);
  } catch {
    return [];
  }
}

function writeHistory(items: string[]) {
  try {
    localStorage.setItem(VAULT_HISTORY_KEY, JSON.stringify(items.slice(0, VAULT_HISTORY_MAX)));
  } catch {
    /* ignore */
  }
}

function makeNode(name: string, path: string, type: "directory" | "file"): TreeNode {
  return { name, path, type, expanded: false, loading: false };
}

async function ensureVault(rootPath: string) {
  const vaultDir = `${rootPath}/.triptych`;
  const vaultFile = `${vaultDir}/vault.json`;
  if (!(await exists(vaultDir))) {
    await mkdir(vaultDir, { recursive: true });
  }
  if (!(await exists(vaultFile))) {
    const initial = {
      version: 1,
      createdAt: new Date().toISOString(),
      rootPath,
      bookmarks: {},
      recentFiles: [],
    };
    await writeTextFile(vaultFile, JSON.stringify(initial, null, 2));
  }
}

async function loadChildren(path: string): Promise<TreeNode[]> {
  const entries = await readDir(path);
  const kids = entries
    // Skip the vault dir + macOS metadata noise. Hidden dotfiles stay hidden.
    .filter((e) => e.name !== ".triptych" && !e.name.startsWith("."))
    .map((e) =>
      makeNode(e.name, `${path}/${e.name}`, e.isDirectory ? "directory" : "file"),
    );
  kids.sort((a, b) => {
    if (a.type === b.type) return a.name.localeCompare(b.name);
    return a.type === "directory" ? -1 : 1;
  });
  return kids;
}

// Pure recursive update — find the node at `targetPath` and run `update` on it.
function updateNode(
  node: TreeNode,
  targetPath: string,
  update: (n: TreeNode) => TreeNode,
): TreeNode {
  if (node.path === targetPath) return update(node);
  if (!node.children) return node;
  return { ...node, children: node.children.map((c) => updateNode(c, targetPath, update)) };
}

type Props = {
  /** Opens the selected Library file in the mounted Reader workspace. */
  onOpenFile?: (request: ReaderOpenRequest) => void;
};

const EXTRACT_EXTS = new Set(["epub", "md", "markdown", "txt"]);

export function Library({ onOpenFile }: Props = {}) {
  const { vaultPath, loaded: vaultLoaded, setVaultPath, clearVaultPath } = useVault();
  const [root, setRoot] = useState<TreeNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [extractPath, setExtractPath] = useState<string | null>(null);
  const [vaultWritable, setVaultWritable] = useState(false);
  // Transient banner used for "this file type isn't supported by the Reader"
  // and similar in-context messages. Auto-clears after a few seconds.
  const [notice, setNotice] = useState<string | null>(null);
  // Most-recently-connected vault paths (newest first, max 3). Persisted.
  const [history, setHistory] = useState<string[]>(() => readHistory());

  const pushHistory = useCallback((path: string) => {
    setHistory((prev) => {
      const next = [path, ...prev.filter((p) => p !== path)].slice(0, VAULT_HISTORY_MAX);
      writeHistory(next);
      return next;
    });
  }, []);

  const removeHistory = useCallback((path: string) => {
    setHistory((prev) => {
      const next = prev.filter((p) => p !== path);
      writeHistory(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // Connect (or re-connect) to a folder. Returns true on success so callers
  // can decide whether to persist the path / clear a stale saved path.
  const connectToPath = useCallback(async (selected: string): Promise<boolean> => {
    setError(null);
    setSelectedPath(null);
    setConnecting(true);

    let canWriteVault = true;
    try {
      await ensureVault(selected);
    } catch (e) {
      // Still try to read the folder even if we can't write the vault file.
      canWriteVault = false;
      const msg = e instanceof Error ? e.message : String(e);
      setError(`Could not initialize vault file (${msg}). Showing read-only view.`);
    }
    setVaultWritable(canWriteVault);

    const name = selected.split("/").filter(Boolean).pop() ?? selected;
    const initial: TreeNode = {
      ...makeNode(name, selected, "directory"),
      expanded: true,
      loading: true,
    };
    setRoot(initial);

    try {
      const children = await loadChildren(selected);
      setRoot((prev) =>
        prev && prev.path === selected ? { ...initial, children, loading: false } : prev,
      );
      setConnecting(false);
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(`Could not read folder: ${msg}`);
      setRoot((prev) =>
        prev && prev.path === selected ? { ...initial, children: [], loading: false } : prev,
      );
      setConnecting(false);
      return false;
    }
  }, []);

  const handleConnect = useCallback(async () => {
    setError(null);
    try {
      const selected = await open({ directory: true, multiple: false });
      if (!selected || typeof selected !== "string") return;
      const ok = await connectToPath(selected);
      if (ok) {
        setVaultPath(selected);
        pushHistory(selected);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [connectToPath, pushHistory, setVaultPath]);

  // Connect from a clicked history entry. If the saved path no longer reads,
  // drop it from history so a stale entry doesn't linger.
  const handleConnectFromHistory = useCallback(async (path: string) => {
    const ok = await connectToPath(path);
    if (ok) {
      setVaultPath(path);
      pushHistory(path);
    } else {
      removeHistory(path);
    }
  }, [connectToPath, pushHistory, removeHistory, setVaultPath]);

  const handleDisconnect = () => {
    setRoot(null);
    setSelectedPath(null);
    setExtractPath(null);
    setVaultWritable(false);
    setError(null);
    clearVaultPath();
  };

  // Auto-load the vault from shared context on first mount. The context
  // restores `vaultPath` from localStorage so this runs after a restart
  // too. If the saved path no longer reads, clear it so we don't keep
  // failing on every launch.
  useEffect(() => {
    if (!vaultLoaded) return;
    if (!vaultPath) return;
    if (root?.path === vaultPath) return;
    (async () => {
      const ok = await connectToPath(vaultPath);
      if (ok) {
        pushHistory(vaultPath);
      } else {
        clearVaultPath();
        removeHistory(vaultPath);
      }
    })();
  }, [vaultLoaded, vaultPath, root?.path, connectToPath, pushHistory, removeHistory, clearVaultPath]);

  const handleToggleDir = useCallback(async (node: TreeNode) => {
    if (node.type !== "directory") return;

    // Already expanded → collapse.
    if (node.expanded) {
      setRoot((prev) =>
        prev ? updateNode(prev, node.path, (n) => ({ ...n, expanded: false })) : prev,
      );
      return;
    }

    // Children already loaded → just expand.
    if (node.children) {
      setRoot((prev) =>
        prev ? updateNode(prev, node.path, (n) => ({ ...n, expanded: true })) : prev,
      );
      return;
    }

    // Load children, then expand.
    setRoot((prev) =>
      prev ? updateNode(prev, node.path, (n) => ({ ...n, loading: true })) : prev,
    );
    try {
      const children = await loadChildren(node.path);
      setRoot((prev) =>
        prev
          ? updateNode(prev, node.path, (n) => ({
              ...n,
              children,
              loading: false,
              expanded: true,
            }))
          : prev,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(`Could not read ${node.path}: ${msg}`);
      setRoot((prev) =>
        prev
          ? updateNode(prev, node.path, (n) => ({
              ...n,
              children: [],
              loading: false,
              expanded: true,
            }))
          : prev,
      );
    }
  }, []);

  const handleFileClick = (node: TreeNode) => {
    setSelectedPath(node.path);
    setExtractPath(null);
    setNotice(null);
  };

  const openInReader = useCallback((path: string) => {
    const cls = classifyPath(path);
    if (!cls) {
      const ext = path.split(".").pop() ?? "";
      setNotice(`Reader does not support .${ext || "unknown"} files.`);
      return;
    }
    if (!root) return;
    onOpenFile?.({
      path,
      source: "vault",
      vaultRoot: root.path,
      vaultWritable,
    });
  }, [onOpenFile, root, vaultWritable]);

  const revealSelected = useCallback(async () => {
    if (!selectedPath) return;
    try {
      await revealItemInDir(selectedPath);
    } catch (e) {
      setNotice(`Could not reveal file: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, [selectedPath]);

  const renderNode = (node: TreeNode, depth = 0) => {
    const isDir = node.type === "directory";
    const ext = node.name.includes(".")
      ? node.name.split(".").pop()!.toLowerCase()
      : "";
    const isEbook = !isDir && EBOOK_EXTS.has(ext);
    const isSelected = selectedPath === node.path;

    return (
      <div key={node.path} className="font-mono">
        <div
          className={`flex items-center gap-2 py-1 pr-3 cursor-pointer transition-colors select-none ${
            isSelected
              ? "bg-black text-white dark:bg-white dark:text-black"
              : "hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
          } ${node.loading ? "opacity-60" : ""}`}
          style={{ paddingLeft: `${depth * 1.25 + 0.5}rem` }}
          onClick={() => (isDir ? handleToggleDir(node) : handleFileClick(node))}
          onDoubleClick={() => {
            if (!isDir) openInReader(node.path);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (isDir) void handleToggleDir(node);
            else openInReader(node.path);
          }}
          tabIndex={0}
          role="treeitem"
          aria-selected={!isDir ? isSelected : undefined}
        >
          {/* Caret column */}
          <span className="shrink-0 inline-flex w-4 justify-center">
            {isDir ? (
              node.expanded ? (
                <ChevronDown size={14} />
              ) : (
                <ChevronRight size={14} />
              )
            ) : null}
          </span>

          {/* Type icon */}
          {isDir ? (
            node.expanded ? (
              <FolderOpen size={16} className="shrink-0" />
            ) : (
              <Folder size={16} className="shrink-0" />
            )
          ) : (
            <FileText size={16} className={`shrink-0 ${isEbook ? "" : "opacity-50"}`} />
          )}

          {/* Name */}
          <span
            className={
              isDir
                ? "font-bold uppercase tracking-wider text-xs truncate"
                : `text-sm truncate ${isEbook ? "" : "opacity-70"}`
            }
          >
            {node.name}
          </span>

          {/* Extension chip for ebook-shaped files */}
          {isEbook && (
            <span className="ml-auto font-mono text-[0.6rem] uppercase tracking-widest opacity-60 shrink-0">
              .{ext}
            </span>
          )}
        </div>

        {/* Children */}
        {isDir && node.expanded && node.children && (
          <>
            {node.children.length === 0 ? (
              <div
                className="font-mono text-xs italic opacity-40 py-1"
                style={{ paddingLeft: `${(depth + 1) * 1.25 + 0.5 + 1.5}rem` }}
              >
                — empty —
              </div>
            ) : (
              node.children.map((c) => renderNode(c, depth + 1))
            )}
          </>
        )}
      </div>
    );
  };

  const relativeSelected =
    selectedPath && root ? selectedPath.replace(root.path, "") || "/" : null;

  // Recent vaults list (newest first, max 3, excluding the one currently open).
  const renderHistory = () => {
    const items = history.filter((p) => p !== root?.path);
    if (items.length === 0) return null;
    return (
      <div className="flex flex-col gap-1">
        <div className="font-mono text-[0.6rem] uppercase tracking-widest opacity-60 flex items-center gap-1 mb-1">
          <Clock size={11} /> Recent
        </div>
        {items.map((path) => {
          const name = path.split("/").filter(Boolean).pop() ?? path;
          return (
            <div
              key={path}
              className="border border-black dark:border-white flex items-stretch group"
              title={path}
            >
              <button
                onClick={() => handleConnectFromHistory(path)}
                disabled={connecting}
                className="flex-1 min-w-0 text-left px-2 py-1.5 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors disabled:opacity-50"
              >
                <div className="font-mono text-xs truncate">{name}</div>
                <div className="font-mono text-[0.55rem] opacity-60 truncate group-hover:opacity-100">
                  {path}
                </div>
              </button>
              <button
                onClick={() => removeHistory(path)}
                className="px-2 border-l border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
                aria-label={`Forget ${name}`}
                title="Forget this vault"
              >
                <X size={11} />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const selectedName = selectedPath?.split("/").filter(Boolean).pop() ?? null;
  const selectedExt = selectedName?.includes(".")
    ? selectedName.split(".").pop()!.toLowerCase()
    : "";
  const canOpenSelected = selectedPath ? classifyPath(selectedPath) !== null : false;
  const canExtractSelected = EXTRACT_EXTS.has(selectedExt);

  return (
    <div className="library-shell grow h-full overflow-hidden bg-white dark:bg-black text-black dark:text-white">
      <aside className="library-sidebar border-r border-black dark:border-white">
        <div className="library-pane-header">
          <span>Library</span>
          {root && (
            <div className="flex items-center gap-1">
              <button type="button" onClick={handleConnect} title="Switch vault" aria-label="Switch vault">
                <FolderOpen size={14} />
              </button>
              <button type="button" onClick={handleDisconnect} title="Disconnect vault" aria-label="Disconnect vault">
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        {!root ? (
          <div className="library-connect-panel">
            <div>
              <h2>Choose your working library</h2>
              <p>Triptych reads files in place and keeps its metadata inside a hidden <span className="font-mono">.triptych/</span> folder.</p>
            </div>
            <button type="button" onClick={handleConnect} disabled={connecting} className="library-primary-command">
              <Folder size={16} /> {connecting ? "Connecting…" : "Connect folder"}
            </button>
            {renderHistory()}
          </div>
        ) : (
          <>
            <div className="library-vault-path" title={root.path}>{root.path}</div>
            <div className="library-tree" role="tree" aria-label="Library files">
              {renderNode(root)}
            </div>
          </>
        )}

        {(error || notice) && (
          <div className="library-notice" role="status">
            {error || notice}
          </div>
        )}
      </aside>

      <section className="library-workspace">
        {extractPath ? (
          <Magnifier sourcePath={extractPath} embedded onClose={() => setExtractPath(null)} />
        ) : selectedPath ? (
          <>
            <div className="library-workspace-header">
              <span>{selectedExt ? selectedExt.toUpperCase() : "FILE"}</span>
              <span className="truncate">{relativeSelected}</span>
            </div>
            <div className="library-file-detail">
              <div className="library-file-heading">
                <FileText size={30} strokeWidth={1.35} />
                <div className="min-w-0">
                  <h1>{selectedName}</h1>
                  <p>{selectedPath}</p>
                </div>
              </div>
              <div className="library-file-actions" aria-label="File actions">
                {canOpenSelected && (
                  <button type="button" onClick={() => openInReader(selectedPath)} className="is-primary">
                    <BookOpen size={16} /> Open in Reader
                  </button>
                )}
                {canExtractSelected && (
                  <button type="button" onClick={() => setExtractPath(selectedPath)}>
                    <Scissors size={16} /> Extract
                  </button>
                )}
                <button type="button" onClick={() => void revealSelected()}>
                  <ExternalLink size={16} /> Reveal in Finder
                </button>
              </div>
              <p className="library-file-hint">Double-click the file in the Library, or press Enter, to open it in Reader.</p>
            </div>
          </>
        ) : (
          <div className="library-empty-workspace">
            <ArrowLeft size={22} />
            <div>
              <h1>Select a file</h1>
              <p>Reader and Extract actions appear here when the selected format supports them.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/** Compatibility export for older imports while the product name is Library. */
export const Archiver = Library;
