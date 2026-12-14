/* Totone Studio Desktop App (Electron Main Process)
   - Zero-flash darkroom window with internal localhost loopback server (100% WebGPU, Workers & RAW speed)
   - Native OS Menus (File -> Open RAW, Sample 16-bit RAW, Photo & RAW Mode, Polaroid Studio, Export)
   - OS Double-Click / Open-With file associations for DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, TIFF, JPG, PNG, .totone */
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const { execFile } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

if (process.platform === 'win32') {
  app.setAppUserModelId('xyz.averybeuth.totone');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm'
};

const OPEN_EXT_RE = /\.(dng|cr2|cr3|nef|nrw|arw|raf|orf|rw2|pef|srw|3fr|raw|tif|tiff|jpg|jpeg|png|webp|gif|bmp|avif|psd|cube|totone)$/i;

let mainWindow = null;
let server = null;
let serverPort = 0;
let pendingFilePath = null;

function getWebRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'web');
  }
  return path.resolve(__dirname, '..');
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const root = getWebRoot();
    server = http.createServer((req, res) => {
      try {
        const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
        let fp = path.normalize(path.join(root, cleanUrl));
        if (!fp.startsWith(root)) {
          res.writeHead(403); res.end('Forbidden'); return;
        }
        if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) {
          if (!cleanUrl.endsWith('/')) {
            res.writeHead(301, { Location: cleanUrl + '/' });
            res.end();
            return;
          }
          fp = path.join(fp, 'index.html');
        }
        if (!fs.existsSync(fp)) {
          res.writeHead(404); res.end('Not found'); return;
        }
        const ext = path.extname(fp).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        fs.createReadStream(fp).pipe(res);
      } catch (e) {
        res.writeHead(500); res.end('Server error');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      serverPort = server.address().port;
      resolve(serverPort);
    });
  });
}

function sendFileToRenderer(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return;
  if (!mainWindow || mainWindow.isDestroyed()) {
    pendingFilePath = filePath;
    return;
  }
  try {
    const buf = fs.readFileSync(filePath);
    const name = path.basename(filePath);
    mainWindow.webContents.send('totone:open-file', {
      name,
      mime: MIME[path.extname(name).toLowerCase()] || 'application/octet-stream',
      bytes: new Uint8Array(buf)
    });
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  } catch (err) {
    console.error('Failed to read file:', err);
  }
}

async function openNativeFileDialog() {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Open Photo, Camera RAW, or Totone Project',
    properties: ['openFile'],
    filters: [
      {
        name: 'All Photos, RAW, PSD & LUTs',
        extensions: ['dng', 'cr2', 'cr3', 'nef', 'nrw', 'arw', 'raf', 'orf', 'rw2', 'pef', 'srw', '3fr', 'raw', 'tif', 'tiff', 'jpg', 'jpeg', 'png', 'webp', 'avif', 'psd', 'cube', 'totone']
      },
      {
        name: 'Camera RAW Files',
        extensions: ['dng', 'cr2', 'cr3', 'nef', 'nrw', 'arw', 'raf', 'orf', 'rw2', 'pef', 'srw', '3fr', 'raw', 'tif', 'tiff']
      },
      { name: 'Standard Images & PSD', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp', 'psd'] },
      { name: '3D Cinema LUTs (.cube)', extensions: ['cube'] },
      { name: 'Totone Projects', extensions: ['totone'] }
    ]
  });
  if (!res.canceled && res.filePaths?.[0]) {
    sendFileToRenderer(res.filePaths[0]);
  }
}

function createWindowsDesktopShortcut() {
  if (process.platform !== 'win32') {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Totone Studio',
      message: 'On macOS and Linux, drag Totone Studio to your Applications folder or Dock.'
    });
    return;
  }
  const bat = path.join(__dirname, 'Create-Desktop-Shortcut.bat');
  if (fs.existsSync(bat)) {
    execFile('cmd.exe', ['/c', bat, '--silent'], { windowsHide: true }, (err) => {
      if (err) {
        dialog.showErrorBox('Shortcut Error', 'Could not create Desktop shortcut: ' + err.message);
      } else {
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'Totone Studio',
          message: 'Desktop & Start Menu shortcuts created!',
          detail: 'You can now launch Totone Studio right from your Desktop or Start Menu.'
        });
      }
    });
  }
}

function buildAppMenu() {
  const send = (action) => mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents.send('totone:menu', action);
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Start New Project', accelerator: 'CmdOrCtrl+Shift+N', click: () => send('new-project') },
        { label: 'Home & Projects', click: () => send('home') },
        { type: 'separator' },
        { label: 'Open Photo / Camera RAW…', accelerator: 'CmdOrCtrl+O', click: openNativeFileDialog },
        { label: 'Open Sample 16-bit HDR RAW', click: () => send('sample-raw') },
        { label: 'New Blank Canvas…', accelerator: 'CmdOrCtrl+N', click: () => send('new-canvas') },
        { label: 'Previous Sessions…', click: () => send('sessions') },
        { label: 'Save / Open .totone Project…', accelerator: 'CmdOrCtrl+S', click: () => send('project') },
        { type: 'separator' },
        { label: 'Export Photo…', accelerator: 'CmdOrCtrl+E', click: () => send('export') },
        { type: 'separator' },
        { label: 'Create Desktop Shortcut…', click: createWindowsDesktopShortcut },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: () => send('undo') },
        { label: 'Redo', accelerator: 'CmdOrCtrl+Shift+Z', click: () => send('redo') },
        { label: 'Reset to Original Upload', click: () => send('reset-orig') },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { type: 'separator' },
        { label: 'Select All Canvas', click: () => send('sel-all') },
        { label: 'Invert Selection', click: () => send('sel-inv') },
        { label: 'Clear Selection', click: () => send('sel-clr') },
        { type: 'separator' },
        { label: 'Search All Tools (Spotlight)…', accelerator: 'CmdOrCtrl+K', click: () => send('cmd') }
      ]
    },
    {
      label: 'Photo',
      submenu: [
        { label: 'RAW Develop Studio', click: () => send('tab:raw') },
        { label: 'Presets Browser (Pop-Out)', click: () => send('popout-presets') },
        { label: 'Color Grading & Curves', click: () => send('tab:grade') },
        { label: 'Light & Levels', click: () => send('tab:adjust') },
        { label: 'Color Palette & Replace', click: () => send('tab:colour') },
        { type: 'separator' },
        { label: 'Auto Enhance Tone', click: () => send('auto-tone') },
        { label: 'Toggle Black & White', click: () => send('toggle-bw') },
        { label: 'Toggle HDR', click: () => send('toggle-hdr') },
        { type: 'separator' },
        { label: 'Crop & Straighten', click: () => send('tab:crop') },
        { label: 'Masking & Retouch', click: () => send('tab:masking') },
        { type: 'separator' },
        { label: 'Compare Before / After', click: () => send('cmp') },
        { label: 'Split Before / After View', click: () => send('split-cmp') }
      ]
    },
    {
      label: 'Film & FX',
      submenu: [
        { label: 'Polaroid & Analog Film Studio', click: () => send('polaroid') },
        {
          label: '1-Click Polaroid & Film Recipes',
          submenu: [
            { label: 'SX-70 Golden Leak', click: () => send('pol-recipe:sx70-gold') },
            { label: 'Polaroid 600 Glossy', click: () => send('pol-recipe:p600-gloss') },
            { label: 'Instax Flash Party', click: () => send('pol-recipe:instax-party') },
            { label: 'CineStill 800T Halation', click: () => send('pol-recipe:cine-hal') },
            { label: '120 Medium Format Portra', click: () => send('pol-recipe:med120') },
            { label: 'Super 8 Warm Burn', click: () => send('pol-recipe:super8') },
            { label: 'Expired 1998 Dust', click: () => send('pol-recipe:exp98') },
            { label: 'Contax T2 Direct Flash', click: () => send('pol-recipe:contax-flash') },
            { label: '35mm Contact Strip', click: () => send('pol-recipe:strip35') },
            { label: 'Analog Filter Only (Clean)', click: () => send('pol-recipe:clean-grain') }
          ]
        },
        { type: 'separator' },
        { label: '52 Live Filters Studio', click: () => send('tab:filters') },
        { label: 'Optical Fisheye Lens Studio', click: () => send('fisheye') },
        { label: 'Old Paper, Grain & Light Leaks', click: () => send('tab:glints') },
        { label: 'Borders & Frames', click: () => send('tab:borders') },
        { type: 'separator' },
        { label: 'ASCII Studio', click: () => send('mode:ascii') }
      ]
    },
    {
      label: 'AI & Layers',
      submenu: [
        { label: 'AI Studio (Remove BG / Upscale / Bokeh)', click: () => send('tab:ai') },
        { label: 'Local AI Image Generator (WebGPU)…', click: () => send('ai-gen') },
        { type: 'separator' },
        { label: 'Layers Panel', click: () => send('tab:layers') },
        { label: 'Typography & Text', click: () => send('tab:text') },
        { label: 'Design & Stickers', click: () => send('tab:design') },
        { label: 'Mood Boards & Grids', click: () => send('tab:boards') },
        { type: 'separator' },
        { label: 'Flatten All Layers', click: () => send('flatten') }
      ]
    },
    {
      label: 'Workspace',
      submenu: [
        { label: 'All Studio', accelerator: 'Alt+1', click: () => send('mode:all') },
        { label: 'Photo & RAW Darkroom', accelerator: 'Alt+2', click: () => send('mode:photo') },
        { label: 'Basic Editor', accelerator: 'Alt+3', click: () => send('mode:basic') },
        { label: 'Presets & Film', accelerator: 'Alt+4', click: () => send('mode:presets') },
        { label: 'AI & Cutout', accelerator: 'Alt+5', click: () => send('mode:ai') },
        { label: 'FX & Optical', accelerator: 'Alt+6', click: () => send('mode:fx') },
        { label: 'Design & Print', accelerator: 'Alt+7', click: () => send('mode:design') },
        { label: 'ASCII Studio', accelerator: 'Alt+8', click: () => send('mode:ascii') },
        { label: 'Video Frames', accelerator: 'Alt+9', click: () => send('mode:video') },
        { label: 'Astrophotography & Stacking', click: () => send('mode:astro') },
        { type: 'separator' },
        { label: 'Split Panels Menu…', click: () => send('split-panels') }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => send('zoom-in') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => send('zoom-out') },
        { label: 'Fit to Screen', accelerator: 'CmdOrCtrl+0', click: () => send('zoom-fit') },
        { label: '1:1 Actual Print Size', click: () => send('zoom-1to1') },
        { type: 'separator' },
        { label: 'Toggle Clean View (Hide Panels)', click: () => send('zen') },
        { label: 'Toggle Measuring cm Grid', click: () => send('cmgrid') },
        { label: 'Toggle Live RGB Histogram', click: () => send('hist') },
        { type: 'separator' },
        { label: 'Themes & Settings…', accelerator: 'CmdOrCtrl+,', click: () => send('settings') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function findArgFile(argv) {
  for (const arg of argv.slice(1)) {
    if (!arg.startsWith('-') && OPEN_EXT_RE.test(arg) && fs.existsSync(arg)) return arg;
  }
  return null;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    const f = findArgFile(argv);
    if (f) sendFileToRenderer(f);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('open-file', (e, filePath) => {
    e.preventDefault();
    sendFileToRenderer(filePath);
  });

  app.whenReady().then(async () => {
    await startStaticServer();
    buildAppMenu();

    ipcMain.handle('totone:open-dialog', openNativeFileDialog);

    const startInPhoto = process.argv.includes('--photo-mode');
    pendingFilePath = pendingFilePath || findArgFile(process.argv);

    const winIco = path.join(__dirname, 'icon.ico');
    const appIcon = (process.platform === 'win32' && fs.existsSync(winIco))
      ? winIco
      : path.join(getWebRoot(), 'icon-512.png');

    mainWindow = new BrowserWindow({
      width: 1440,
      height: 920,
      minWidth: 960,
      minHeight: 620,
      title: 'Totone Studio',
      backgroundColor: '#0b0b0e',
      icon: appIcon,
      show: true,
      autoHideMenuBar: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    });

    mainWindow.once('ready-to-show', () => {
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//.test(url) && !url.startsWith(`http://127.0.0.1:${serverPort}`)) {
        shell.openExternal(url);
        return { action: 'deny' };
      }
      return { action: 'allow' };
    });

    mainWindow.webContents.on('did-finish-load', () => {
      if (pendingFilePath) {
        const fp = pendingFilePath;
        pendingFilePath = null;
        setTimeout(() => sendFileToRenderer(fp), 280);
      }
    });

    const query = startInPhoto ? '?mode=photo' : '';
    mainWindow.loadURL(`http://127.0.0.1:${serverPort}/index.html${query}`);
  });

  app.on('window-all-closed', () => {
    if (server) { try { server.close(); } catch {} }
    if (process.platform !== 'darwin') app.quit();
  });
}
