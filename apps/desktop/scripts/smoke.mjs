import { globSync } from 'node:fs';
import { _electron } from 'playwright';

const BINARIES = {
  darwin: 'release/mac*/blubb.io.app/Contents/MacOS/blubb.io',
  win32: 'release/win-unpacked/blubb.io.exe',
  linux: 'release/blubbio-linux.AppImage',
};

const [executablePath] = globSync(BINARIES[process.platform]);
if (executablePath === undefined) throw new Error('No packaged app: run `npm run package` first');

const app = await _electron.launch({
  executablePath,
  args: process.platform === 'linux' ? ['--no-sandbox'] : [],
});
const page = await app.firstWindow();
await page.waitForURL('https://blubb.io/welcome');
if ((await page.evaluate(() => typeof window.blubbioDiscord)) !== 'function')
  throw new Error("The page can't reach Discord: is dist/preload.cjs in the app?");
if (process.platform !== 'darwin') {
  const opensInFullScreen = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].isFullScreen(),
  );
  if (!opensInFullScreen) throw new Error("The game didn't open in full screen");
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setFullScreen(false));
  const openWiki = () => page.evaluate(() => void window.open('/wiki', 'wiki', 'popup'));
  await Promise.all([app.waitForEvent('window'), openWiki()]);
  await page.waitForTimeout(2000);
  const { fullScreen, titleBarHeight, menus } = await app.evaluate(({ BrowserWindow }) => {
    const windows = BrowserWindow.getAllWindows();
    const game = BrowserWindow.fromId(1);
    return {
      fullScreen: game.isFullScreen(),
      titleBarHeight: game.getBounds().height - game.getContentBounds().height,
      menus: windows.filter((window) => window.isMenuBarVisible()).length,
    };
  });
  if (fullScreen)
    throw new Error("The game stayed in full screen, so its title bar wasn't checked");
  const systemDrawsTitleBar = process.platform === 'win32';
  if (systemDrawsTitleBar && titleBarHeight < 20)
    throw new Error('No title bar shows above the game in a window');
  if (menus > 0) throw new Error(`${menus} windows show a menu`);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.fromId(1).focus());
  await page.waitForTimeout(500);
  await openWiki();
  await page.waitForTimeout(2000);
  const gameIsInFront = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.fromId(1).isFocused(),
  );
  if (gameIsInFront) throw new Error('A window opened again stays behind the game');
}
console.log(`${executablePath} opened ${page.url()}`);
await app.close();
