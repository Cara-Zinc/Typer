async (page) => {
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.addInitScript(() => {
    const base = "/test/app";
    const files = JSON.parse(sessionStorage.getItem("test.files") || "null") || {
      [base + "/habits/tokens.json"]: JSON.stringify({ tokens: 20 }),
      [base + "/habits/task_log.json"]: "[]",
      "/test/vault/sample.md": "# Sample\n\nOriginal reader text.\n",
      "/test/vault/notes.txt": "A short reading fixture.\n\nSecond paragraph.",
    };
    const callbacks = new Map();
    const listeners = new Map();
    let id = 0;
    const win = { fullscreen: false, top: false, closable: true, closed: false };
    const test = window.__test = { files, win, calls: [], failWindow: false, offset: 0 };
    const realNow = Date.now;
    Date.now = () => realNow() + test.offset;
    test.emit = (event) => {
      for (const cb of listeners.get(event) || []) callbacks.get(cb)?.({ event, payload: null });
    };
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: "main" }, currentWebview: { label: "main", windowLabel: "main" } },
      transformCallback(cb) { callbacks.set(++id, cb); return id; },
      unregisterCallback(cb) { callbacks.delete(cb); },
      async invoke(cmd, args = {}, options = {}) {
        test.calls.push(cmd);
        if (cmd === "plugin:path|resolve_directory") return base;
        if (cmd === "plugin:dialog|open") return "/test/vault";
        if (cmd === "plugin:fs|exists") return args.path in files || [base, base + "/habits", base + "/pets", "/test/vault"].includes(args.path);
        if (cmd === "plugin:fs|mkdir") return;
        if (cmd === "plugin:fs|read_text_file") {
          if (!(args.path in files)) throw new Error("Missing fixture: " + args.path);
          return Array.from(new TextEncoder().encode(files[args.path]));
        }
        if (cmd === "plugin:fs|read_file") return Array.from(new TextEncoder().encode(files[args.path]));
        if (cmd === "plugin:fs|write_text_file") {
          const path = decodeURIComponent(options.headers.path);
          files[path] = new TextDecoder().decode(new Uint8Array(args));
          sessionStorage.setItem("test.files", JSON.stringify(files));
          return;
        }
        if (cmd === "plugin:fs|read_dir") return args.path === "/test/vault" ? [
          { name: "sample.md", isFile: true, isDirectory: false, isSymlink: false },
          { name: "notes.txt", isFile: true, isDirectory: false, isSymlink: false },
        ] : [];
        if (cmd === "plugin:event|listen") {
          const handlers = listeners.get(args.event) || new Set();
          handlers.add(args.handler);
          listeners.set(args.event, handlers);
          return args.handler;
        }
        if (cmd === "plugin:event|unlisten") { listeners.get(args.event)?.delete(args.eventId); return; }
        if (cmd.startsWith("plugin:window|")) {
          if (test.failWindow) throw new Error("Simulated window API failure");
          const command = cmd.split("|")[1];
          if (command === "is_fullscreen") return win.fullscreen;
          if (command === "is_always_on_top") return win.top;
          if (command === "is_closable") return win.closable;
          if (command === "set_fullscreen" || command === "set_simple_fullscreen") win.fullscreen = args.value;
          if (command === "set_always_on_top") win.top = args.value;
          if (command === "set_closable") win.closable = args.value;
          if (command === "close") win.closed = true;
          return;
        }
        if (cmd === "plugin:opener|reveal_item_in_dir") return;
        throw new Error("Unhandled test IPC: " + cmd);
      },
    };
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener(event, handler) { listeners.get(event)?.delete(handler); } };
    const NativeAudio = window.Audio;
    window.Audio = function (...args) {
      const audio = new NativeAudio(...args);
      test.audio = audio;
      return audio;
    };
  });
  await page.reload();
  await page.getByRole("navigation", { name: "Primary workflow" }).waitFor();
  return await page.locator("body").ariaSnapshot();
}
