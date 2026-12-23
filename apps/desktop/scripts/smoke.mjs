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
console.log(`${executablePath} opened ${page.url()}`);
await app.close();
