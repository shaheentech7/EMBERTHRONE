const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('emberthroneDesktop', {
  isDesktop: true,
  platform: process.platform,
  getInfo: () => ipcRenderer.invoke('ember:get-info'),
  saveWorldBackup: (worldId, jsonContent) =>
    ipcRenderer.invoke('ember:save-world-backup', { worldId, jsonContent }),
  openSavesFolder: () => ipcRenderer.invoke('ember:open-saves-folder'),
  notify: (title, body) => ipcRenderer.invoke('ember:notify', { title, body }),
  windowAction: (action) => ipcRenderer.invoke('ember:window-action', action),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('ember:update-status', listener);
    return () => ipcRenderer.removeListener('ember:update-status', listener);
  },
});
