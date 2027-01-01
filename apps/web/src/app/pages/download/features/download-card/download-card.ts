import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import { MenuSound } from '../../../../core/audio/menu-sound';
import {
  DESKTOP_SYSTEM,
  type DesktopSystem,
  MAYBE_A_COMPUTER,
} from '../../../../core/desktop/desktop-app';
import { PAPER } from '../../../../core/galaxy/galaxy-page';
import { copyLink } from '../../../../core/toasts/copy-link';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { FormButton } from '../../../../ui/form-button/form-button';

interface Download {
  system: DesktopSystem;
  name: string;
  color: string;
  file: string;
  firstStart: readonly string[];
}

const DOWNLOADS_URL = 'https://github.com/Zytronik/blubbio/releases/download/desktop';

const DOWNLOADS: readonly Download[] = [
  {
    system: 'mac',
    name: 'macOS',
    color: css({ '--planet': '{colors.moon.desktopApp}' }),
    file: 'blubbio-mac.dmg',
    firstStart: [
      'Open the app. macOS blocks it the first time.',
      'Open System Settings, then Privacy & Security.',
      'Choose Open Anyway.',
    ],
  },
  {
    system: 'windows',
    name: 'Windows',
    color: css({ '--planet': '{colors.moon.channel}' }),
    file: 'blubbio-windows.exe',
    firstStart: [
      'Open the app. Windows warns you the first time.',
      'Choose More info.',
      'Choose Run anyway.',
    ],
  },
  {
    system: 'linux',
    name: 'Linux',
    color: css({ '--planet': '{colors.mode.singleplayer}' }),
    file: 'blubbio-linux.AppImage',
    firstStart: ['Open the properties of the file.', 'Allow it to run as a program.', 'Open it.'],
  },
];

const steps = css.raw({
  gridArea: '1 / 1',
  display: 'flex',
  flexDir: 'column',
  stageGap: 10,
  transitionProperty: 'opacity, visibility',
  transitionDuration: 'normal',
});

const others = css.raw({
  display: 'flex',
  flexDir: 'column',
  gap: '12',
  animationStyle: 'rise',
  after: 700,
});

@Component({
  selector: 'app-download-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, MenuSound],
  host: { '[class]': 'styles.root' },
  template: `
    <section data-paper [class]="styles.card + ' ' + (shown()?.color ?? '')">
      @if (shown(); as download) {
        <div [class]="styles.cardHead">
          <h2 #heading tabindex="-1" [class]="styles.system">{{ download.name }}</h2>
          @if (download.system === system) {
            <p [class]="styles.yours">Your system</p>
          }
        </div>
        <p [class]="styles.text">The same account and the same games. It needs the internet.</p>
        <a
          appButton
          [href]="url + '/' + download.file"
          [attr.aria-label]="'Download for ' + download.name"
          >download</a
        >
        <h3 [class]="styles.heading">The first start</h3>
        <div [class]="styles.starts">
          @for (start of downloads; track start.system) {
            <ol
              role="list"
              aria-label="The first start"
              [class]="start === download ? styles.steps : styles.otherSteps"
            >
              @for (step of start.firstStart; track step) {
                <li [class]="styles.step">
                  <span aria-hidden="true" [class]="styles.number">{{ $index + 1 }}</span>
                  {{ step }}
                </li>
              }
            </ol>
          }
        </div>
      } @else {
        <h2 [class]="styles.system">On your computer</h2>
        <p [class]="styles.text">
          The app is for macOS, Windows and Linux. Open this page there to download it.
        </p>
        <p [class]="styles.address">{{ address }}</p>
        <button type="button" appButton (click)="copy()">copy the link</button>
      }
    </section>
    <div [class]="shown() || maybeAComputer ? styles.others : styles.othersOnWide">
      <h2 [class]="styles.heading">
        {{ shown() ? 'Another computer?' : 'On a computer now?' }}
      </h2>
      <div [class]="styles.systems">
        @for (other of others(); track other.system) {
          <button type="button" appMenuSound [class]="styles.other" (click)="show(other.system)">
            {{ other.name }}
            <span aria-hidden="true" [class]="styles.dot + ' ' + other.color"></span>
          </button>
        }
      </div>
    </div>
  `,
})
export class DownloadCard {
  protected readonly system = inject(DESKTOP_SYSTEM);
  private readonly injector = inject(Injector);
  protected readonly maybeAComputer = inject(MAYBE_A_COMPUTER);
  private readonly toasts = inject(ToastStore);
  private readonly picked = signal(this.system);
  protected readonly shown = computed(() =>
    DOWNLOADS.find(({ system }) => system === this.picked()),
  );
  protected readonly others = computed(() =>
    DOWNLOADS.filter(({ system }) => system !== this.picked()),
  );
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  protected readonly url = DOWNLOADS_URL;
  protected readonly address = `${location.host}/download`;
  protected readonly downloads = DOWNLOADS;

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', stageGap: 34 }),
    card: css(PAPER, {
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-start',
      stageGap: 16,
      rotate: { _wide: '2deg' },
      animationStyle: 'glideIn',
      after: 500,
    }),
    cardHead: css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      w: 'full',
    }),
    system: css({
      textStyle: 'galaxy.section',
      fontSize: { base: 'stageSection', _wide: 'stageHeading' },
      ring: 'none',
    }),
    yours: css({ textStyle: 'galaxy.label' }),
    text: css({ textStyle: 'galaxy.lead' }),
    address: css({ textStyle: 'galaxy.row' }),
    heading: css({ textStyle: 'galaxy.card', fontSize: 'stageAction' }),
    starts: css({ display: 'grid' }),
    steps: css(steps),
    otherSteps: css(steps, { opacity: 'hidden', visibility: 'hidden' }),
    step: css({
      display: 'flex',
      gap: '12',
      textStyle: 'galaxy.lead',
      fontSize: 'stageRow',
    }),
    number: css({
      flexShrink: '0',
      display: 'grid',
      placeItems: 'center',
      w: '[1.6em]',
      h: '[1.6em]',
      rounded: 'full',
      bg: 'sky.ink',
      color: 'sky.star',
      textStyle: 'galaxy.label',
    }),
    others: css(others),
    othersOnWide: css(others, { display: { base: 'none', _wide: 'flex' } }),
    systems: css({ display: 'flex', flexDir: { base: 'column', _short: 'row' }, gap: '12' }),
    other: css({
      flex: { _short: '1' },
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8',
      py: '12',
      px: { base: '24', _short: '16' },
      rounded: 'mode',
      bg: 'bg.surface',
      textStyle: 'galaxy.row',
      cursor: 'pointer',
      transitionProperty: 'background-color',
      transitionDuration: 'normal',
      _hover: { bg: 'bg.raised' },
    }),
    dot: css({ stageW: 22, stageH: 22, rounded: 'full', bg: '[var(--planet)]' }),
  };

  protected show(system: DesktopSystem): void {
    this.picked.set(system);
    afterNextRender(() => this.heading()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }

  protected copy(): Promise<boolean> {
    return copyLink(this.toasts, `${location.origin}/download`, 'Open it on your computer.');
  }
}
