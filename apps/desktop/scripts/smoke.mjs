import { globSync } from 'node:fs';
import { _electron } from 'playwright';

const BINARIES = {
  darwin: 'release/mac*/blubb.io.app/Contents/MacOS/blubb.io',
  win32: 'release/win-unpacked/blubb.io.exe',
  linux: 'release/linux-unpacked/desktop',
};

const [executablePath] = globSync(BINARIES[process.platform]);
if (executablePath === undefined) throw new Error('No packaged app: run `npm run package` first');

const app = await _electron.launch({
  executablePath,
  args: process.platform === 'linux' ? ['--no-sandbox'] : [],
});
const page = await app.firstWindow();
await page.waitForURL('https://blubb.io/**');
await page.getByRole('button', { name: 'Play as guest' }).waitFor();
console.log(`${executablePath} opened ${page.url()}`);
await app.close();
