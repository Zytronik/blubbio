import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  inject,
  resource,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { loaded } from '../../../../core/api/loaded';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { AuthStore } from '../../../../core/auth/auth.store';
import { PlayDevice } from '../../../../core/game/play-device';
import { Galaxy } from '../../../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES, PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { hasLanded } from '../../../../core/galaxy/has-landed';
import { formatResult } from '../../../../core/game/format-result';
import { SoloRecordsService } from '../../../../core/game/solo-records';
import { SoloRun } from '../../../../core/game/solo-run';
import { BackKey, dialogOpen } from '../../../../core/navigation/back-key';
import { BackLink } from '../../../../features/back-link/back-link';
import { KeyHints } from '../../../../ui/key-hints/key-hints';
import { PlayBlocked } from '../../../../ui/play-blocked/play-blocked';
import { TryAgain } from '../../../../ui/try-again/try-again';
import { DeepestRuns } from '../deepest-runs/deepest-runs';

const SINGLEPLAYER = '/solo';

@Component({
  selector: 'app-survival-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, DeepestRuns, KeyHints, MenuSound, PlayBlocked, TryAgain],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + color">
      <div [class]="styles.title">
        <p [class]="styles.overline">Singleplayer</p>
        <h1 [class]="styles.name">survival</h1>
      </div>
      <div [class]="styles.about">
        <p>
          Rows push in faster and faster. Nothing refills the board, and the pressure only grows.
        </p>
        @if (device.blocker(); as blocker) {
          <app-play-blocked [blocker]="blocker" />
        }
      </div>
      <div [class]="styles.side">
        <div [class]="styles.top">
          <section
            aria-label="Your longest run"
            [class]="styles.longest"
            [attr.aria-busy]="records.isLoading() || null"
          >
            <span [class]="styles.label">Your longest</span>
            @if (records.error()) {
              <p role="alert" [class]="styles.note">
                It didn't load ·
                <app-try-again [pending]="records.isLoading()" (retry)="records.reload()" />
              </p>
            } @else if (shown(); as all) {
              <span [class]="styles.time">{{ all.yours ? time(all.yours.result) : '–' }}</span>
              <span [class]="styles.note">{{ note() }}</span>
            } @else {
              <span
                [class]="styles.hidden"
                role="status"
                aria-label="Loading your longest run"
              ></span>
            }
          </section>
          @if (device.canPlay()) {
            <button
              #start
              type="button"
              appMenuSound
              [disabled]="run.starting()"
              [attr.aria-busy]="run.starting() || null"
              [class]="styles.play"
              (click)="play()"
            >
              <span [class]="styles.playName">play</span>
              @if (run.starting()) {
                <span aria-hidden="true" [class]="styles.starting">
                  <span [class]="spinnerStyles"></span>
                </span>
              }
            </button>
          }
        </div>
        <app-deepest-runs [class]="styles.runs" />
      </div>
      <app-key-hints [enter]="device.canPlay() ? 'play' : null">
        <app-back-link [path]="singleplayer" />
      </app-key-hints>
    </main>
  `,
})
export class SurvivalLobby {
  private readonly galaxy = inject(Galaxy);
  private readonly auth = inject(AuthStore);
  private readonly api = inject(SoloRecordsService);
  private readonly backKey = inject(BackKey);
  private readonly start = viewChild<ElementRef<HTMLButtonElement>>('start');
  protected readonly run = inject(SoloRun);
  protected readonly device = inject(PlayDevice);

  protected readonly color = PLANET_COLORS.survival;
  protected readonly singleplayer = SINGLEPLAYER;

  protected readonly records = resource({
    params: () => this.auth.user()?.username,
    loader: ({ params: username }) => this.api.load('survival', username),
  });
  protected readonly shown = computed(() => loaded(this.records));
  protected readonly note = computed(() => {
    const yours = this.shown()?.yours;
    if (!yours) return 'No runs yet';
    return yours.rank === null ? 'In this browser' : `#${yours.rank} global`;
  });

  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    title: css({
      pos: 'absolute',
      stageX: { base: 20, _wide: 60 },
      insetBlockStart: { base: 'greetingTop', _wide: 'modeTitleTop' },
      transform: { base: 'rotate(-3deg)', _wide: 'rotate(-8deg)' },
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 320,
    }),
    overline: css({ textStyle: 'galaxy.overline', layerStyle: 'muted' }),
    name: css({
      textStyle: 'galaxy.mode',
      layerStyle: 'planetTitle',
    }),
    about: css({
      display: 'flex',
      flexDir: 'column',
      gap: '12',
      stagePt: { base: 346, _wide: 0 },
      pos: { _wide: 'absolute' },
      stageX: { _wide: 70 },
      stageY: { _wide: 730 },
      stageW: { _wide: 640 },
      textStyle: 'galaxy.intro',
      animationStyle: 'rise',
      after: 400,
    }),
    side: css({
      display: 'flex',
      flexDir: 'column',
      stageGap: { base: 32, _wide: 30 },
      pos: { _wide: 'absolute' },
      stageX: { _wide: 860 },
      insetBlockStart: { _wide: 'pickedCardTop' },
      insetBlockEnd: { _wide: 'aboveKeyHints' },
      stageW: { _wide: 520 },
    }),
    top: css({
      display: 'flex',
      flexShrink: '0',
      stageGap: { base: 18, _wide: 22 },
      animationStyle: 'rise',
      after: 460,
    }),
    longest: css({
      display: 'flex',
      flexDir: 'column',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      flex: '1',
      minW: '0',
      minH: 'longest',
      stagePt: 14,
      stagePb: 14,
      stagePs: { base: 16, _wide: 22 },
      stagePe: { base: 16, _wide: 22 },
      rounded: 'mode',
      bg: '[var(--planet)]',
      color: 'sky.ink',
      layerStyle: 'planetPop',
      '--pop': '{colors.sky.star}',
    }),
    label: css({ textStyle: 'galaxy.overline' }),
    time: css({ textStyle: 'galaxy.card', fontVariantNumeric: 'tabular-nums' }),
    note: css({ textStyle: 'galaxy.label' }),
    hidden: css({ srOnly: true }),
    play: css({
      display: 'grid',
      placeItems: 'center',
      pos: 'relative',
      stageW: { base: 108, _wide: 170 },
      flexShrink: '0',
      rounded: 'mode',
      bg: 'sky.star',
      color: 'sky.ink',
      layerStyle: 'planetPop',
      '--pop': 'var(--planet)',
      cursor: 'pointer',
      animationStyle: 'pop',
      after: 520,
      transitionProperty: 'transform, box-shadow, opacity',
      transitionDuration: 'fast',
      _enabled: {
        _hover: {
          layerStyle: 'planetPopIn',
          _before: { content: '""', pos: 'absolute', inset: '-8', rounded: 'mode' },
        },
      },
      _disabled: { opacity: 'muted', cursor: 'not-allowed' },
    }),
    playName: css({ textStyle: 'galaxy.card' }),
    starting: css({ pos: 'absolute', insetBlockEnd: '12' }),
    runs: css({ display: 'flex', flexDir: 'column', flex: '1', minH: '0' }),
  };

  constructor() {
    this.galaxy.showWhileOpen('survival');
    this.galaxy.pickedMode.set('survival');
  }

  protected time(ms: number): string {
    return formatResult('survival', ms);
  }

  protected play(): void {
    void this.run.play('survival');
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, SINGLEPLAYER)) return;
    if (dialogOpen() || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== 'Enter' || event.target !== document.body) return;
    event.preventDefault();
    const button = this.start()?.nativeElement;
    if (button && hasLanded(button)) button.click();
  }
}
