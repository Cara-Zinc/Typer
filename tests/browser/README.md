# Integration smoke tests

Run from the repository root with Node.js and Playwright CLI available. Start
`npm run dev -- --host 127.0.0.1 --port 1421` in a separate terminal (or use another
available port in the open command). Then:

```sh
mkdir -p output/playwright
npx --package @playwright/cli playwright-cli -s=triptych-integration open http://127.0.0.1:1421
npx --package @playwright/cli playwright-cli -s=triptych-integration run-code --filename tests/browser/setup.js
npx --package @playwright/cli playwright-cli -s=triptych-integration run-code --filename tests/browser/integration.js
npx --package @playwright/cli playwright-cli -s=triptych-integration run-code --filename tests/browser/workspaces.js
npx --package @playwright/cli playwright-cli -s=triptych-integration run-code --filename tests/browser/room.js
npx --package @playwright/cli playwright-cli -s=triptych-integration close
```

Use a fresh, dedicated browser session. Setup resets storage in that session and
installs an in-memory Tauri filesystem/window adapter. No real vault, tokens,
inventory, or room files are read or written. Screenshots go to the ignored
`output/playwright/` directory. These scripts are not imported by the app.

Coverage:
- Four navigation entries at 1920x1280, 1180x820, 834x1194 and 820x640; header
  and chapter-sidebar collapse, More-menu Escape and theme switching.
- Actual writing deltas, reading-time pause on hidden tabs, editor state retention,
  and isolation of hidden onboarding keyboard shortcuts.
- Reader and Typer Lock-In, early exit/cancel, completion reward, task history
  preservation after manual logging, immediate daily-stat refresh, loop/mute/volume.
- Close-request confirmation, window-state restoration, and API failure fallback.
- Library connection, single-click selection, Enter/double-click opening,
  Markdown autosave, embedded batch/single extraction.
- New companion roster/adoption/rematch, Feed and reward entries, main-branch
  furniture grid snapping/collision rejection, last-workspace and data persistence.

Native window calls are simulated, not a substitute for macOS fullscreen/window
manager testing. Audio uses the real bundled MP3; audible quality and the completion
cue still require listening. EPUB/PDF extraction and backup import/export are not
covered by these scripts. Build checks: `npm run lint`, `npm run build:mac`, and
`npm run tauri -- build --debug --no-bundle`.
