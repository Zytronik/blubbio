import { join } from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { type Discord, connectDiscord } from './discord';
import { linkTarget } from './links';

const GAME_URL = app.isPackaged ? 'https://blubb.io' : 'http://localhost:4200';
const LOAD_ABORTED = -3;
const APP_ID = 'io.blubb.desktop';

const HAS_MENU_IN_WINDOW = process.platform !== 'darwin';

function openInBrowser(link: string): void {
  if (linkTarget(link, GAME_URL) === 'browser') void shell.openExternal(link);
}

function askBeforeLeavingGame(window: BrowserWindow): void {
  window.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(window, {
      type: 'question',
      message: 'Leave the game?',
      detail: 'Your running game ends if you leave now.',
      buttons: ['Stay', 'Leave'],
      defaultId: 0,
      cancelId: 0,
    });
    if (choice === 1) event.preventDefault();
  });
}

function keepLinksOutside(window: BrowserWindow): void {
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (linkTarget(url, GAME_URL) === 'game') return { action: 'allow' };
    openInBrowser(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event) => {
    if (linkTarget(event.url, GAME_URL) === 'game') return;
    event.preventDefault();
    openInBrowser(event.url);
  });
}

function hideMenuInNewWindows(window: BrowserWindow): void {
  if (!HAS_MENU_IN_WINDOW) return;
  window.webContents.on('did-create-window', (opened) => opened.removeMenu());
}

function bringToFront(window: BrowserWindow): void {
  if (window.isMinimized()) window.restore();
  window.focus();
}

function bringReopenedWindowsToFront(window: BrowserWindow): void {
  window.webContents.on('did-create-window', (opened) => {
    opened.webContents.on('did-navigate', () => bringToFront(opened));
  });
}

function showInFullScreenWithoutMenu(window: BrowserWindow): void {
  window.setMenuBarVisibility(false);
  window.setFullScreen(true);
  window.show();
}

async function offerRetry(window: BrowserWindow, failedUrl: string): Promise<void> {
  const { response } = await dialog.showMessageBox(window, {
    type: 'error',
    message: "Can't reach blubb.io",
    detail: 'Check your internet connection and try again.',
    buttons: ['Try again', 'Quit'],
    defaultId: 0,
    cancelId: 1,
  });
  if (response === 0) window.webContents.loadURL(failedUrl).catch(() => undefined);
  else app.quit();
}

function flashWhenGameCalls(window: BrowserWindow): void {
  window.webContents.on('page-title-updated', () => {
    if (!window.isFocused()) window.flashFrame(true);
  });
  window.on('focus', () => window.flashFrame(false));
}

function openGame(): void {
  const window = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    ...(HAS_MENU_IN_WINDOW ? { show: false } : { fullscreen: true }),
    backgroundColor: '#000000',
    webPreferences: { preload: join(import.meta.dirname, 'preload.cjs') },
  });
  if (HAS_MENU_IN_WINDOW) showInFullScreenWithoutMenu(window);
  askBeforeLeavingGame(window);
  flashWhenGameCalls(window);
  window.on('closed', () => app.quit());
  window.webContents.on('did-fail-load', (_event, code, _description, url, isMainFrame) => {
    if (isMainFrame && code !== LOAD_ABORTED) void offerRetry(window, url);
  });
  window.loadURL(GAME_URL).catch(() => undefined);
}

function showOnDiscord(): void {
  let discord: Discord | null = null;
  ipcMain.on('discord', ({ senderFrame }, appId: string, activity: object | null) => {
    if (senderFrame?.origin !== new URL(GAME_URL).origin) return;
    if (!discord && activity === null) return;
    discord ??= connectDiscord(appId);
    discord.show(activity);
  });
}

function focusGame(): void {
  const [window] = BrowserWindow.getAllWindows();
  if (window !== undefined) bringToFront(window);
}

function passLinkToGame(link: string): void {
  const event = `new CustomEvent('blubbio:link', { detail: ${JSON.stringify(link)} })`;
  for (const { webContents } of BrowserWindow.getAllWindows())
    webContents.executeJavaScript(`window.dispatchEvent(${event})`).catch(() => undefined);
  focusGame();
}

if (app.requestSingleInstanceLock()) {
  if (process.platform === 'win32') app.setAppUserModelId(APP_ID);
  if (process.platform === 'darwin') app.userAgentFallback += ' PasskeysInBrowser';
  app.on('open-url', (event, link) => {
    event.preventDefault();
    passLinkToGame(link);
  });
  app.on('second-instance', focusGame);
  app.on('browser-window-created', (_event, window) => {
    keepLinksOutside(window);
    hideMenuInNewWindows(window);
    bringReopenedWindowsToFront(window);
  });
  showOnDiscord();
  void app.whenReady().then(openGame);
} else {
  app.quit();
}
