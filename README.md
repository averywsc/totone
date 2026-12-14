# Totone Studio (`v17.1`)

[![Live Web App](https://img.shields.io/badge/Live-totone.averybeuth.xyz-0b0b0e?style=for-the-badge)](https://totone.averybeuth.xyz/)
[![Download App](https://img.shields.io/badge/Download-Desktop%20%26%20Mobile-1d4ed8?style=for-the-badge)](https://totone.averybeuth.xyz/download/)
[![Version](https://img.shields.io/badge/Version-v17.1-15151b?style=for-the-badge)](#whats-new-in-v17)
[![Offline & Private](https://img.shields.io/badge/Privacy-100%25%20Local%20%26%20Offline-0f766e?style=for-the-badge)](#install-desktop--mobile-app)
[![Buy Me a Coffee](https://img.shields.io/badge/Support-Buy%20Me%20a%20Coffee-fbbf24?style=for-the-badge&logo=buy-me-a-coffee&logoColor=0b0b0e)](https://buymeacoffee.com/averyuwubaka)

> **A free, zero-build photo editor, 16-bit Camera RAW darkroom, Cinema Scopes & `.cube` LUT grader, Pro Retouch studio, real-photo merch mockup engine, Vector/Brand Kit suite, ASCII Video studio, and local WebGPU AI app** — running 100% locally on your device with zero uploads, zero accounts, and full offline Desktop + Mobile PWA support.

---

## What's New in `v17`

- **Pro Retouch & Smart Object Eraser (`Edit → Retouch`)** — Multi-scale content-aware object removal with surrounding texture synthesis, 1-click seamless Spot Heal, and aligned Clone Stamp with live source reticle.
- **Cinema Scopes & 3D `.cube` LUT Engine (`Color → Scopes & LUT`)** — Live **RGB Parade**, **IRE Luma Waveform**, calibrated **Rec.709 Vectorscope** (with Skin-Tone I-Line), **RGB Clipping Histogram**, 8 built-in Cinema 3D LUTs, custom `.cube` import (17³ / 33³ / 65³ trilinear), and **33³ `.cube` LUT export** for DaVinci Resolve, Premiere Pro & Lightroom.
- **Multi-Photo Batch Studio & `.ZIP` Export (`Edit → Batch`)** — Sync cinema looks, exposure/grade, aspect crops, resize, Gallery/Polaroid/35mm frames, and watermarks across 100+ photos at once with instant offline `.ZIP` export.
- **Real-Photo Products & Merch Studio (`Products`)** — 8 real studio-photographed blanks with antialiased GrabCut masks (T-Shirt, Hoodie, 3D Wrapped Mug, Gallery Poster, Tote, Phone Case, Cap, Die-Cut Sticker), interactive HSL Recolor Brush, Selective Color Swap, and 7 procedural Metallic & Foil textures.
- **ASCII Video Studio (`FX → ASCII`)** — Live image, video, and webcam ASCII with custom color restriction (`2–32` colors or custom palettes), video object isolation (*Click Object, Drag Box, Auto-Detect Moving Object, Click BG Remove*), and direct `.WebM` video recording.
- **Creative Suite Expansion (`Design`)** — **Totone Vector** (Bézier SVG logo design & Booleans), **Totone Type Lab** (variable font axes, 3D extrude, curved paths & foil text), **Totone Brand Kit** (K-Means++ photo palette extraction, WCAG 2.1 contrast checker & 1920×1080 Brand Sheet generator), and unlimited multi-photo interactive **Mood & Photo Boards**.
- **3D Depth-Aware Relight (`Color → Relight 3D`)** — Draggable 3D studio point lights & specular highlights powered by on-device **Depth Anything V2**.
- **Astrophotography & Stacking Studio (`Astro`)** — Kappa-Sigma stacking, Light/Dark/Flat/Bias calibration, star alignment, 2D DBE light-pollution removal, SCNR green removal, Arcsinh stretch & star reduction.
- **Native Mobile Split-View, Smooth Touch Scrolling & In-App Patch Notes** — Opening any mobile drawer smoothly shrinks the canvas above it so you always see both image and controls, with single-finger momentum scrolling and searchable **Patch Notes** right inside `Settings`.

---

## Complete Studio Breakdown

### 1. Camera RAW Darkroom, Cinema Scopes & Color Grading (`Color` Rail)
- **16-bit Camera RAW Decoder (`RAW`)** — Opens `DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, PEF, SRW, TIFF` with binary EXIF parsing, linear Bayer DNG demosaicing, linear EV/Highlights/Shadows/Whites/Blacks, Kelvin White Balance presets, 7 Camera Profiles, ACES Filmic highlight roll-off, Chroma/Luma Denoise, and a built-in real Canon EOS 70D 16-bit Sample RAW.
- **Cinema Scopes & 3D `.cube` LUTs (`Scopes & LUT`)** — Live RGB Parade, IRE Waveform, Rec.709 Vectorscope + Skin-Tone I-Line, Clipping Histogram, 8 Cinema LUTs (*Kodak 2383 Print, Fuji 3513 Teal/Orange, Arri Alexa 709, Bleach Bypass, Tokyo Night Neon, Warm Editorial, Tri-X 400 Silver, Golden Kodak*), custom `.cube` import, and 33³ `.cube` export.
- **3D Depth Relight (`Relight 3D`)** — Drag up to 3 colored 3D studio point lights directly over your photo with Z-depth (front/backlight), Blinn-Phong specular highlights, edge rim light, bloom, and on-device `Depth Anything V2` geometry.
- **Lightroom-Style Color Grade (`Grade`, `Presets`, `Light`, `Palette`)** — 24 cinema grade presets, Basic Develop sliders, Point Color skin/concert recovery, 8-band HSL mixer, 3-Way Color Grading Wheels, RGB spline curves, shareable `?look=` links, and multi-stop OKLab gradient maps.
- **Polaroid & Authentic Analog Film (`Film`)** — 18 film & Polaroid stocks, 10 one-click analog recipes, red highlight halation bloom, instant direct flash falloff, chemical gloss sheen, procedural dust/scratches, 7 light leak styles, and 16 physical frames (*Polaroid 600, Instax Mini, 120 Medium Format, Super 8*).

### 2. Pro Retouch, Batch Processing, Layers & Masking (`Edit` & `Layers` Rails)
- **Pro Retouch & Object Eraser (`Retouch`)** — Content-aware multi-scale object removal with natural texture synthesis, 1-click seamless Spot Heal, and aligned/unaligned Clone Stamp with live canvas cursor & source reticle.
- **Multi-Photo Batch Studio (`Batch`)** — Queue up to 100+ photos (or load the 4-photo studio Demo Set), sync looks/exposure/contrast/warmth/vignette/grain, crop aspect ratios, resize, add Gallery/Polaroid/35mm borders & custom watermarks, and download everything as one offline `.ZIP`.
- **Full Multi-Layer & `.PSD` Engine (`Layers`)** — Drag-and-drop reorder, live blend-mode wheel preview, layer search & color tags, Figma-style align & snap guides, non-destructive layer & vector masks, Adobe `.PSD` multi-layer import (`ag-psd`), and Export All Layers `.ZIP`.
- **Cutout, Multi-Mask, Crop, Draw, Warp & Overlays** — Magic Wand, Lasso, Luminosity Range & Multi-Mask studio, 8-tip Draw engine with mirror symmetry, Liquify Sculpt, Privacy Redact, and 36+ HD procedural overlays (window blinds, palm gobos, shrink wrap, gold foil leaf, light leaks, grain).

### 3. Real-Photo Products, Merch, Recolor & Metallic Studio (`Products` Rail)
- **8 Commercial Studio Product Mockups** — Real studio photography with antialiased GrabCut masks: **T-Shirt**, **Hoodie**, **3D Wrapped Coffee Mug**, **Gallery Framed Poster**, **Woven Tote Bag**, **Matte Phone Case**, **Brushed Twill Cap**, and **Die-Cut Vinyl Sticker**.
- **Interactive Placement & Finishes** — Drag directly on the mockup to position artwork, scroll to scale, pick from 9 garment swatches or any hex color, swap backdrops (*Studio Original, Dark Studio, Warm Plaster, Concrete, Daylight, Transparent PNG*), choose print finishes (*Screen Print, Embroidered, Distressed, 24K Gold Foil, Liquid Chrome*), send to canvas, or export `2048×2048` PNG.
- **Recolor & Metallic Shaders** — Interactive HSL Recolor Brush (preserves real folds & lighting), Eyedropper Selective Color Swap, Brand Palette Duotone, and 7 procedural Metallic & Foil textures with 3D alpha bevel embossing.

### 4. Creative Design Suite (`Design` Rail)
- **Totone Vector (`Vector`)** — Interactive Bézier pen & vector shapes, boolean/path ops, stroke & offset outlines, Send to Merch, and clean `.SVG` export.
- **Totone Type Lab (`Type Lab`)** — Variable font axes (Size, Weight, Tracking, Slant), curved text paths, 3D extrusion depth, and metallic/chrome/gold typography.
- **Totone Brand Kit (`Brand Kit`)** — K-Means++ 6-color photo palette extraction, WCAG 2.1 contrast auditing (`AAA / AA / AA Large / Fail`), font pairing preview, `.totone-brand` JSON import/export, and 1-click `1920×1080` Brand Guidelines Sheet generator.
- **Mood Boards, Multi-Page Decks, Mosaic & QR Studio** — Unlimited multi-photo interactive Mood & Photo Boards, Canva-style Multi-Page designs with Magic Resize, Photo Tile Mosaic walls (`10×10` to `100×100`), 12 editable templates, custom local font uploads (`.ttf/.otf/.woff2`), and 8-mode scannable Creative QR codes.

### 5. On-Device AI, ASCII Video, 52 Live FX & Astrophotography (`AI`, `FX`, `Video`, `Astro` Rails)
- **On-Device WebGPU/WASM AI (`AI`)** — `RMBG-1.4` & `MODNet` neural background removal with live Erase/Restore touch-up brush & Backdrop Swapper, `2×/3×/4×` ESRGAN AI upscaling, `Depth Anything V2` portrait bokeh, local Hugging Face image generation, Reinhard `lαβ` Movie Color Transfer, OCR text grab, Smart Auto-Crop, and CLAHE photo restoration.
- **ASCII Video & Image Studio (`FX → ASCII`)** — 14 character & Braille sets, real-time video/webcam/image conversion, Color Restriction (`2–32` colors or custom chips + presets), Video Object Selection (*Click Object, Drag Box, Auto-Detect Moving Object, Click BG Remove*), `.WebM` video recording, and PNG/SVG/TXT/HTML export.
- **52 Live FX, Optical Fisheye, Retro & Pro Lab** — 8mm Optical Fisheye, Tilt-Shift, Cinestill 800T halation, CRT/Pixel dithering, 3D Card Rotator, Screenshot Beautifier, SVG Vectorizer, Animated GIF maker, Low-Poly Delaunay, Pixel Sort, Document Scanner, and CMYK Soft-Proof / 300 DPI PDF export.
- **Video Frame Extractor (`Video`) & Astrophotography (`Astro`)** — Frame-by-frame MP4/WebM stepping & contact sheets, plus full deep-sky astrophotography stacking & calibration.

---

## Install Desktop & Mobile App

- **Web App**: Open **[totone.averybeuth.xyz](https://totone.averybeuth.xyz/)**
- **Download Page**: Visit **[totone.averybeuth.xyz/download/](https://totone.averybeuth.xyz/download/)**
- **Windows Desktop**: Run `download/Totone-Studio-Installer.bat` (or `download/Create-Totone-Shortcut.bat`) for a Desktop & Start Menu shortcut, or run the native Electron wrapper:
  ```bash
  cd desktop && npm install && npm start
  ```
- **iOS / Android / Desktop PWA**: Install straight to your Home Screen, Dock, or Taskbar for offline use and OS file associations (`.DNG`, `.CR2`, `.CR3`, `.NEF`, `.ARW`, `.PSD`, `.cube`, `.totone`).

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Alt+1` – `Alt+0` | Switch Curated Workspace Modes (All, Photo & RAW, Basic, Presets, AI, FX, Design, Products, ASCII, Astro) |
| `Ctrl+K` or `/` | Spotlight Command Palette |
| `Ctrl+,` | Settings, Themes, Shortcuts & Patch Notes |
| `Ctrl+Shift+N` | Start New Project (auto-saves current work to Sessions) |
| `Ctrl+S` / `Ctrl+E` | Pro Export Studio |
| `Ctrl+Z` / `Ctrl+Y` | True Multi-Step Undo / Redo |
| `Ctrl+J` | Duplicate active layer |
| `Ctrl+V` / `Ctrl+Shift+C` | Paste layer / Copy rendered canvas PNG |
| `Ctrl+'` | Toggle Canvas Rulers & Snap Grid |
| `Tab` | Clean View (hide panels) |
| `Hold \` | Compare original before/after |
| `[` / `]` | Resize active brush |
| `Double-click slider` | Reset slider to default |

---

## Architecture

Totone Studio is a zero-build static app — serve the root directory with any static HTTP server or deploy directly to GitHub Pages:

```text
totone/
├── index.html                  # App shell, floating v2 workspace, modals & Settings (with Patch Notes)
├── manifest.json               # Standalone PWA manifest + OS RAW/PSD/.cube file_handlers
├── sw.js                       # Offline Network-First Service Worker cache
├── assets/mockups/             # 8 real commercial studio product blank photos + GrabCut masks
├── download/                   # Seamless full-bleed video Download showcase & Windows installers
├── desktop/                    # Electron Desktop App (v17.0) with native menus & file associations
├── css/
│   ├── core.css                # Base layout & canvas controls
│   ├── studio.css              # Core studio styling
│   ├── studio-pro-ui.css       # Pro darkroom & tool styling
│   └── studio-v2.css           # Totone 2.0 floating glass UI, 9 themes & non-blocking mobile split-view
└── js/
    ├── core.js                 # Core canvas renderer, layers, masks, history & .totone I/O
    ├── studio-v2.js            # Floating rail, homepage gallery & unified v2 chrome
    ├── studio-modes.js         # 10 curated workspace modes & 1-click Homepage Quick Launch
    ├── studio-raw.js           # 16-bit Camera RAW decoder, EXIF HUD & linear develop
    ├── studio-scopes.js        # Live RGB Parade, Waveform, Rec.709 Vectorscope & 3D .cube LUT engine
    ├── studio-retouch.js       # Smart Object Eraser, 1-click Spot Heal & Clone Stamp
    ├── studio-batch.js         # Multi-Photo Batch Studio with offline CRC32 .ZIP exporter
    ├── studio-products.js      # Real-photo product mockups, Recolor Brush & Metallic Foil shaders
    ├── studio-relight.js       # 3D Depth-Aware Relight & Specular Highlights
    ├── studio-vector.js        # Totone Vector Bézier & SVG logo studio
    ├── studio-typelab.js       # Totone Type Lab 3D & variable typography
    ├── studio-brandkit.js      # K-Means++ Brand Kit, WCAG 2.1 contrast & Brand Sheet generator
    ├── studio-ascii.js         # Image/Video/Webcam ASCII Studio, color locks & object isolation
    ├── studio-astro.js         # Astrophotography stacking, calibration, DBE & SCNR
    ├── studio-ai.js            # WebGPU/WASM RMBG-1.4, MODNet, Depth Anything V2 & Creative QR
    ├── studio-polaroid.js      # 18 film/Polaroid stocks, halation, light leaks & 16 frames
    ├── studio-settings.js      # 9 themes, Settings, Shortcuts & Patch Notes tab
    └── ...                     # Mood boards, Mosaic, PSD/Pages, Sessions, Pro Lab & 52 FX modules
```

### Running Locally

```bash
git clone https://github.com/averywsc/totone.git
cd totone
python -m http.server 8802
# Open http://127.0.0.1:8802/
```

---

## Open-Source Credits

Totone Studio builds on and adapts algorithms from open-source projects:

- [**huggingface/transformers.js**](https://github.com/huggingface/transformers.js) (Apache-2.0) — On-device WebGPU/WASM inference (`briaai/RMBG-1.4`, `Xenova/modnet`, `onnx-community/depth-anything-v2-small`)
- [**UpscalerJS**](https://github.com/thekevinscott/UpscalerJS) & [**TensorFlow.js**](https://github.com/tensorflow/tfjs) (MIT / Apache-2.0) — Browser-native ESRGAN super-resolution upscaling
- [**ag-psd**](https://github.com/Agamnentzar/ag-psd) (MIT) — Adobe Photoshop `.PSD` multi-layer importer
- [**smartcrop.js**](https://github.com/jwagner/smartcrop.js) (MIT) — Content-aware auto-cropping
- [**delaunator**](https://github.com/mapbox/delaunator) (ISC) — Fast Delaunay triangulation for Low-Poly SVG art
- [**imagetracerjs**](https://github.com/jankovicsandras/imagetracerjs) (Public Domain) — Raster-to-SVG tracing
- [**gifenc**](https://github.com/mattdesl/gifenc) (MIT) — Client-side animated GIF encoding
- [**tesseract.js**](https://github.com/naptha/tesseract.js) (Apache-2.0) — Local browser OCR
- [**JSZip**](https://github.com/Stuk/jszip) & [**jsPDF**](https://github.com/parallax/jsPDF) (MIT) — Client-side `.ZIP` & 300 DPI `.PDF` exports
- [**exifr**](https://github.com/MikeKovarik/exifr) (MIT) — Camera EXIF metadata reader
- [**qrcode-generator**](https://github.com/kazuhikoarase/qrcode-generator) (MIT) — QR code synthesis
- [**ASDFPixelSort**](https://github.com/kimasendorf/ASDFPixelSort), [**ditherjs**](https://github.com/danielepiccone/ditherjs), **Reinhard `lαβ` Color Transfer**, **Zuiderveld CLAHE** & **Telea-inspired Inpainting**
- [**Wikimedia Commons**](https://commons.wikimedia.org/) & [**Iconify**](https://iconify.design/) — Elements & icon search

---

## Support

If Totone saves you time or helps you make cool work, consider supporting development:
**[buymeacoffee.com/averyuwubaka](https://buymeacoffee.com/averyuwubaka)**
