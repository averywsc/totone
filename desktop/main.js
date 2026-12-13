/* Totone Studio Desktop App (Electron Main Process)
   - Zero-flash darkroom window with internal localhost loopback server (100% WebGPU, Workers & RAW speed)
   - Native OS Menus (File -> Open RAW, Sample 16-bit RAW, Photo & RAW Mode, Polaroid Studio, Export)
   - OS Double-Click / Open-With file associations for DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, TIFF, JPG, PNG, .totone */
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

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

const OPEN_EXT_RE = /\.(dng|cr2|cr3|nef|nrw|arw|raf|orf|rw2|pef|srw|3fr|raw|tif|tiff|jpg|jpeg|png|webp|gif|bmp|avif|totone)$/i;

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
        name: 'All Photos & Camera RAW',
        extensions: ['dng', 'cr2', 'cr3', 'nef', 'nrw', 'arw', 'raf', 'orf', 'rw2', 'pef', 'srw', '3fr', 'raw', 'tif', 'tiff', 'jpg', 'jpeg', 'png', 'webp', 'avif', 'totone']
      },
      {
        name: 'Camera RAW Files',
        extensions: ['dng', 'cr2', 'cr3', 'nef', 'nrw', 'arw', 'raf', 'orf', 'rw2', 'pef', 'srw', '3fr', 'raw', 'tif', 'tiff']
      },
      { name: 'Standard Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp'] },
      { name: 'Totone Projects', extensions: ['totone'] }
    ]
  });
  if (!res.canceled && res.filePaths?.[0]) {
    sendFileToRenderer(res.filePaths[0]);
  }
}

function buildAppMenu() {
  const send = (action) => mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents.send('totone:menu', action);
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Open Photo / Camera RAW…', accelerator: 'CmdOrCtrl+O', click: openNativeFileDialog },
        { label: 'Open Sample 16-bit HDR RAW', click: () => send('sample-raw') },
        { type: 'separator' },
        { label: 'Export Photo…', accelerator: 'CmdOrCtrl+E', click: () => send('export') },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Workspace',
      submenu: [
        { label: 'Photo & RAW Darkroom', accelerator: 'Alt+2', click: () => send('mode-photo') },
        { label: 'Polaroid & Analog Film Studio', click: () => send('polaroid') },
        { label: 'All Studio Tools', accelerator: 'Alt+1', click: () => send('mode-all') },
        { type: 'separator' },
        { label: 'Themes & Settings…', accelerator: 'CmdOrCtrl+,', click: () => send('settings') }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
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

    mainWindow = new BrowserWindow({
      width: 1440,
      height: 920,
      minWidth: 960,
      minHeight: 620,
      title: 'Totone Studio',
      backgroundColor: '#0b0b0e',
      icon: path.join(getWebRoot(), 'icon-512.png'),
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
