const { app, BrowserWindow, ipcMain, Notification, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_ROOT = path.join(__dirname, '..');
const ICON_PATH = path.join(APP_ROOT, 'public', 'pwa-512x512.png');

let mainWindow = null;
let splashWindow = null;

function getSavesDir() {
  const dir = path.join(app.getPath('userData'), 'saves');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getWindowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState() {
  const defaults = { width: 1280, height: 800, isMaximized: false };
  try {
    const file = getWindowStatePath();
    if (!fs.existsSync(file)) return defaults;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      width: typeof parsed.width === 'number' && parsed.width >= 900 ? parsed.width : defaults.width,
      height: typeof parsed.height === 'number' && parsed.height >= 600 ? parsed.height : defaults.height,
      x: typeof parsed.x === 'number' ? parsed.x : undefined,
      y: typeof parsed.y === 'number' ? parsed.y : undefined,
      isMaximized: Boolean(parsed.isMaximized),
    };
  } catch {
    return defaults;
  }
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    fs.writeFileSync(
      getWindowStatePath(),
      JSON.stringify({
        width: bounds.width,
        height: bounds.height,
        x: bounds.x,
        y: bounds.y,
        isMaximized,
      }),
      'utf8',
    );
  } catch {
    // ignore disk errors
  }
}

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 440,
    height: 320,
    frame: false,
    transparent: false,
    resizable: false,
    alwaysOnTop: true,
    center: true,
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    backgroundColor: '#140d09',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  void splashWindow.loadFile(path.join(__dirname, 'splash.html'));
  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

function createMainWindow() {
  const winState = loadWindowState();
  mainWindow = new BrowserWindow({
    width: winState.width,
    height: winState.height,
    x: winState.x,
    y: winState.y,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: 'Emberthrone',
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    backgroundColor: '#1b1410',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  if (winState.isMaximized) {
    mainWindow.maximize();
  }

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  mainWindow.on('close', () => saveWindowState(mainWindow));
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (app.isPackaged) {
    // Runs fully offline in Casual mode and syncs automatically when signed in + online
    void mainWindow.loadFile(path.join(APP_ROOT, 'dist', 'index.html'));
  } else {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:3000';
    void mainWindow.loadURL(devUrl);
  }
}

function registerIpc() {
  ipcMain.handle('ember:get-info', () => ({
    version: app.getVersion(),
    platform: process.platform,
    savesDir: getSavesDir(),
    isPackaged: app.isPackaged,
  }));

  ipcMain.handle('ember:save-world-backup', (_event, payload) => {
    try {
      const worldId = String(payload?.worldId || 'world_default')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64);
      const content = typeof payload?.jsonContent === 'string' ? payload.jsonContent : '';
      if (!content || content.length > 2_000_000) {
        return { ok: false, error: 'Invalid backup payload size.' };
      }
      const target = path.join(getSavesDir(), `${worldId}.json`);
      fs.writeFileSync(target, content, 'utf8');
      return { ok: true, path: target };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Save failed.' };
    }
  });

  ipcMain.handle('ember:open-saves-folder', async () => {
    const dir = getSavesDir();
    const errStr = await shell.openPath(dir);
    return errStr ? { ok: false, dir, error: errStr } : { ok: true, dir };
  });

  ipcMain.handle('ember:notify', (_event, payload) => {
    if (!Notification.isSupported()) return { ok: false };
    const n = new Notification({
      title: String(payload?.title || 'Emberthrone').slice(0, 80),
      body: String(payload?.body || '').slice(0, 200),
      icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    });
    n.show();
    return { ok: true };
  });

  ipcMain.handle('ember:window-action', (_event, action) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
    if (action === 'minimize') {
      mainWindow.minimize();
    } else if (action === 'toggle-fullscreen') {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    } else if (action === 'quit') {
      app.quit();
    }
    return { ok: true };
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  void app.whenReady().then(() => {
    app.setAppUserModelId('com.emberthrone.game');
    registerIpc();
    createSplashWindow();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
