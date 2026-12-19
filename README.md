# لِلتَّذْكِير — Li-Tazkeer

Offline Islamic reminder app (Electron + React + TypeScript + Tailwind + SQLite).

> The Quran, tafsir, translation and hadith data files and the two alert sounds are not included here because
> they belong to their publishers. `npm run data:build` rebuilds the data; add your own audio files.

## Run in development
```bash
npm install
npm run dev
```

## Build the Windows installer (recommended — run on Windows, in this folder)
1. Put the two alert sounds in `src/assets/audio/`:
   `044--.mp3` (Adhan) and `saly-3ala-mo7amad.mp3` (Salli ala Muhammad).
2. ```bash
   npm install
   npm run dist
   ```
3. Results appear in `dist/`:
   * `Li-Tazkeer-Setup-0.1.0.exe` — installer (per-user, no admin rights needed)
   * `Li-Tazkeer-0.1.0-portable.exe` — single-file portable version

`npm run dist:win:installer` or `npm run dist:win:portable` builds just one of them.
The build refuses to run if the two MP3 files are missing (so you never ship a silent Adhan);
set `ALLOW_MISSING_AUDIO=1` to override.

## Where things live after installing
| What | Where |
|---|---|
| Program | `%LOCALAPPDATA%\Programs\Li-Tazkeer\` |
| Alert sounds | `%LOCALAPPDATA%\Programs\Li-Tazkeer\resources\audio\` (you may drop the two MP3s here if they were not bundled) |
| Your data (settings, trackers, journal, database) | `%APPDATA%\Li-Tazkeer\litazkeer.db` |

The very first launch imports the bundled Quran/Hadith/Fatwa data into the database (about 3 seconds, once).
Uninstalling keeps your data folder; delete `%APPDATA%\Li-Tazkeer` to remove it too.

## Regenerate the content data
`npm run data:build` re-downloads and re-verifies everything in `resources/data` (needs Python 3 and internet).
See `resources/data/DATA_SOURCES.md` for sources, verification and licence notes.

## Unsigned builds
The installer is not code-signed, so Windows SmartScreen shows "Windows protected your PC" on first run:
click **More info → Run anyway**. Signing needs a code-signing certificate (set `CSC_LINK` / `CSC_KEY_PASSWORD`).
