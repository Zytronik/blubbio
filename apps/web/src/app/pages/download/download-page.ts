import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { DESKTOP_SYSTEM, type DesktopSystem } from '../../core/desktop/desktop-app';
import { FormButton } from '../../ui/form-button/form-button';
import { Screen } from '../../ui/screen/screen';

interface Download {
  system: DesktopSystem;
  name: string;
  file: string;
  firstStart: string;
}

const DOWNLOADS_URL = 'https://github.com/Zytronik/blubbio/releases/download/desktop';

const DOWNLOADS: Download[] = [
  {
    system: 'windows',
    name: 'Windows',
    file: 'blubbio-windows.exe',
    firstStart: 'Windows warns you the first time. Choose More info, then Run anyway.',
  },
  {
    system: 'mac',
    name: 'macOS',
    file: 'blubbio-mac.dmg',
    firstStart:
      'macOS blocks the first start. Open System Settings, Privacy & Security, and choose Open Anyway.',
  },
  {
    system: 'linux',
    name: 'Linux',
    file: 'blubbio-linux.AppImage',
    firstStart: 'Allow the file to run as a program in its properties, then open it.',
  },
];

@Component({
  selector: 'app-download-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, Screen],
  template: `
    <app-screen title="Desktop app" mode="reading" back="/">
      <p [class]="styles.text">
        blubb.io in its own window, with the same account and games. It needs an internet
        connection.
      </p>
      @for (download of downloads; track download.system) {
        <section [class]="download.system === system ? styles.yours : styles.download">
          @if (download.system === system) {
            <p [class]="styles.label">Your system</p>
          }
          <h2 [class]="styles.name">{{ download.name }}</h2>
          <p [class]="styles.muted">{{ download.firstStart }}</p>
          <a
            appButton
            [tone]="download.system === system ? 'primary' : 'secondary'"
            [href]="url + '/' + download.file"
            >Download for {{ download.name }}</a
          >
        </section>
      }
    </app-screen>
  `,
})
export class DownloadPage {
  protected readonly system = inject(DESKTOP_SYSTEM);
  protected readonly url = DOWNLOADS_URL;
  protected readonly downloads = [
    ...DOWNLOADS.filter(({ system }) => system === this.system),
    ...DOWNLOADS.filter(({ system }) => system !== this.system),
  ];

  protected readonly styles = {
    text: css({ textStyle: 'body.default' }),
    download: css({ display: 'flex', flexDir: 'column', alignItems: 'flex-start', gap: 'stack' }),
    yours: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-start',
      gap: 'stack',
      p: 'section',
      bg: 'bg.surface',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'accent.default',
      rounded: 'md',
    }),
    label: css({ textStyle: 'body.label', color: 'accent.default' }),
    name: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };
}
