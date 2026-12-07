# Triptych

Triptych is a local-first Tauri app for reading, writing, extracting book
sections, organizing a vault, and keeping a habit/reward loop in the same
workspace. The interface follows a strict black-and-white design language;
color is reserved for earned rewards and selected companion accents.

## Workspaces

- Library - the default local vault browser. Select a file to open it in the
  Reader, reveal it in Finder, or extract EPUB/Markdown/text sections without
  leaving the Library workspace.
- Reader - opens EPUB, PDF, DOC/DOCX, Markdown, plain text, JSON, and
  YAML. Markdown supports GFM, task checkboxes, and KaTeX math.
- Typer - typewriter-style writing surface with a chapter sidebar (each
  chapter is a Markdown file under the connected vault's `Drafts/`) and a
  margin-note column for per-paragraph sticky notes.
- Habit - the fourth app-header workspace. Overview holds task logging and
  stats; Rewards holds the shop, slot, owned, and redeemed collections; Room
  holds the companion, furniture, and feeding systems.

## Development

```sh
npm install
npm run build
npm run tauri dev
```

Useful scripts:

- `npm run dev` starts the Vite frontend.
- `npm run build` runs TypeScript and the Vite production build.
- `npm run lint` runs the TypeScript check without emitting files.
- `npm run tauri dev` runs the desktop app for end-to-end smoke testing.

Isolated browser regression steps are documented in [tests/browser/README.md](tests/browser/README.md).

## macOS Application

On a Mac with the development dependencies installed, build a standalone release:

```sh
npm run build:mac
```

The application is written to `src-tauri/target/release/bundle/macos/Triptych.app`.
Open it in Finder, or drag it to Applications for everyday use. The frontend and
Lock-In audio are bundled; Node.js and the development server are not needed to
run the app. The build targets the current Mac's architecture (Apple Silicon or
Intel). Rebuild after source changes to update the application.

The existing `com.triptych.app` identifier is preserved so the application keeps
using its existing app-data location. This command uses ad-hoc signing for local
use, not Apple Developer ID signing or notarization for distribution to other
Macs. See the [Tauri signing guide](https://v2.tauri.app/distribute/sign/macos/)
for distribution signing.

## Local Data

Triptych stores user data locally through Tauri app data directories.

- Habits data: `habits/tokens.json`, `habits/task_log.json`,
  `habits/inventory.json`.
- Real daily reading/writing activity: `habits/activity_log.json`. Lock-In rewards
  update the task log and token balance, not the measured word or page counts.
- Pet and room data: `pets/pet.json`, `pets/room.json`.
- Vault reader annotations: `<vault>/.triptych/reader-annotations.json`.
- Library extracts: `<vault>/.triptych/extracts/<source>/`.
- Typer manuscript: `<vault>/Drafts/_index.json` (chapter metadata) plus one
  `.md` file per chapter (timestamp-prefixed filename, first line is the
  chapter title for legibility outside the app).
- Typer margin notes: `<vault>/Drafts/_notes/<chapter-id>.json`. Each note
  stores a 60-character snippet of its anchor line so it survives light
  edits; deleted-paragraph notes are surfaced as an "orphan" section
  rather than dropped silently.

## Current Roadmap

See [TODO.md](TODO.md) for the stabilization checklist and release backlog.
