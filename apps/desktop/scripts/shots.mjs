import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { _electron } from 'playwright';

const name = process.argv[2];
mkdirSync('shots', { recursive: true });
const shoot = (shot) => {
  const file = resolve('shots', `${name}-${shot}.png`);
  execFileSync('powershell', [
    '-NoProfile',
    '-Command',
    `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size); $i.Save('${file}')`,
  ]);
};
const app = await _electron.launch({ executablePath: 'release/win-unpacked/blubb.io.exe' });
const page = await app.firstWindow();
await page.waitForURL('https://blubb.io/welcome');
await page.waitForTimeout(3000);
await page.goto('https://blubb.io/wiki');
await page.waitForTimeout(6000);
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].focus());
await page.waitForTimeout(2000);
const state = () =>
  app.evaluate(({ BrowserWindow }) =>
    JSON.stringify(
      BrowserWindow.getAllWindows().map((w) => ({
        full: w.isFullScreen(),
        menu: w.isMenuBarVisible(),
        bounds: w.getBounds(),
        content: w.getContentBounds(),
      })),
    ),
  );
console.log(name, 'opened', await state());
shoot('1-opened');
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setFullScreen(false));
await page.waitForTimeout(3000);
console.log(name, 'left full screen', await state());
shoot('2-window');
await Promise.all([app.waitForEvent('window'), page.evaluate(() => void window.open('/patch-notes'))]);
await page.waitForTimeout(8000);
console.log(name, 'second window', await state());
shoot('3-second-window');
await app.close();
