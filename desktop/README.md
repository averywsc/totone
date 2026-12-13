# Totone Studio Desktop App

Run **Totone Studio** as a standalone native desktop app on Windows, macOS, or Linux with full Camera RAW support (`.dng`, `.cr2`, `.cr3`, `.nef`, `.arw`, `.raf`, `.orf`, `.rw2`, `.tif`), dedicated **Photo & RAW Darkroom Mode**, and **Polaroid & Analog Film Overlays**.

## Quick Launch (Windows)
Double-click **`Launch-Totone-App.bat`** — it installs Electron automatically on first run and opens Totone Studio in its own darkroom window.

## Manual Launch (Windows / macOS / Linux)
```bash
cd desktop
npm install
npm start
```
To launch directly into **Photo & RAW Darkroom Mode**:
```bash
npm run start:photo
```

## Build Standalone Installers (`.exe` / `.dmg` / `.AppImage`)
```bash
npm run build:win    # Creates Windows Setup .exe + Portable .exe in desktop/dist/
npm run build:mac    # Creates macOS .dmg in desktop/dist/
npm run build:linux  # Creates Linux .AppImage in desktop/dist/
```
All builds register OS file associations so you can double-click `.dng`, `.cr2`, `.cr3`, `.nef`, `.arw`, `.raf`, `.jpg`, `.png`, or `.totone` files directly to edit them in Totone Studio.
