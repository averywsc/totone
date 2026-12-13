/* Totone Studio Desktop Preload Bridge (Secure Context Isolation) */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('totoneDesktop', {
  isDesktop: true,
  platform: process.platform,
  openFileDialog: () => ipcRenderer.invoke('totone:open-dialog'),
  onOpenFile: (cb) => {
    ipcRenderer.on('totone:open-file', (_event, payload) => cb(payload));
  },
  onMenuAction: (cb) => {
    ipcRenderer.on('totone:menu', (_event, action) => cb(action));
  }
});
