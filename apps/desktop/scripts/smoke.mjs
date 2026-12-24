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
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setFullScreen(false));
  await Promise.all([app.waitForEvent('window'), page.evaluate(() => void window.open('/wiki'))]);
  await page.waitForTimeout(2000);
  const { fullScreen, barHeight, menus } = await app.evaluate(({ BrowserWindow }) => {
    const windows = BrowserWindow.getAllWindows();
    const game = BrowserWindow.fromId(1);
    return {
      fullScreen: game.isFullScreen(),
      barHeight: game.getBounds().height - game.getContentBounds().height,
      menus: windows.filter((window) => window.isMenuBarVisible()).length,
    };
  });
  if (fullScreen) throw new Error("The game stayed in full screen, so its bars weren't checked");
  if (barHeight > 1) throw new Error(`A ${barHeight} px bar shows above the game`);
  if (menus > 0) throw new Error(`${menus} windows show a menu`);
}
console.log(`${executablePath} opened ${page.url()}`);
await app.close();
