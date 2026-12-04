import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { GameState } from '@blubbio/game';
import { seatReplay } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { FormButton } from '../../../components/form-button/form-button';
import { PlayerName } from '../../../components/player-name/player-name';
import { AudioService } from '../../../core/audio/audio.service';
import { MenuSound } from '../../../core/audio/menu-sound';
import { formatGameTime } from '../../../core/game/format-time';
import { eventSounds } from '../../../core/game/game-sounds';
import { GAME_MODE_NAMES } from '../../../core/game/mode-names';
import { readPalette } from '../../../core/game/palette';
import { type StatRow, statRows } from '../../../core/game/stat-rows';
import { downloadReplay } from '../../../core/replays/replay-bytes';
import { type ReplayEngine, loadReplayEngine } from '../../../core/replays/replay-engines';
import { ReplayPlayer, SPEEDS } from '../../../core/replays/replay-player';
import type { LoadedReplay } from '../../../core/replays/replays-api.service';
import { SettingsStore } from '../../../core/settings/settings.store';
import { RateGraph } from '../rate-graph/rate-graph';
import { ShareMenu } from '../share-menu/share-menu';
import { SpeedSlider } from '../speed-slider/speed-slider';

// The watched board and the next ones; bigger lobbies get a grid of small boards with free-for-all.
const MAX_BOARDS = 4;
const JUMP_MS = 5000;
// Faster than this, the sounds would pile up.
const MAX_SOUND_SPEED = 2;

const KEYS = [
  ['Space / K', 'Play or pause'],
  ['← / →', 'Previous or next shot or garbage'],
  ['J / L', '5 s back or forward'],
  ['< / >', 'Slower or faster'],
  ['0–9', 'Jump to 0–90 %'],
  ['Home / End', 'Start or end'],
] as const;

type Renderer = Awaited<ReturnType<ReplayEngine['BoardRenderer']['create']>>;

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && !['checkbox', 'range'].includes(target.type))
  );
}

function sameItems<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i]);
}

function bannerOf(board: GameState): string | null {
  if (board.status === 'lost') return 'KO';
  return board.status === 'won' ? 'Finished!' : null;
}

@Component({
  selector: 'app-replay-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormButton, MenuSound, PlayerName, RateGraph, ShareMenu, SpeedSlider],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    <main [class]="styles.root">
      <header [class]="styles.header">
        <h1 [class]="styles.title">
          Watching
          <app-player-name [username]="watched().username" [plain]="!watched().registered" />
          play <span [class]="modeColors[replay().file.mode]">{{ modeName() }}</span>
        </h1>
        <span [class]="styles.muted">{{ playedAt() }}</span>
        <div [class]="styles.actions">
          <button type="button" appButton tone="secondary" size="sm" (click)="download()">
            Download
          </button>
          @if (replay().gameId; as gameId) {
            <app-share-menu [gameId]="gameId" [t]="t()" [title]="shareTitle()" />
          }
          <a appButton tone="ghost" size="sm" appMenuSound="back" [routerLink]="exitLink()">
            Exit
          </a>
        </div>
      </header>

      <aside [class]="styles.series" aria-label="About this replay">
        @if (replay().series.length > 0) {
          <section [class]="styles.panel">
            <h2 [class]="styles.heading">Games</h2>
            <ol [class]="styles.games">
              @for (game of replay().series; track game.id) {
                <li>
                  <a
                    [routerLink]="['/replays', game.id]"
                    [class]="game.id === replay().gameId ? styles.current : styles.game"
                    [attr.aria-current]="game.id === replay().gameId ? 'page' : null"
                  >
                    Game {{ $index + 1 }} · {{ game.status === 'won' ? 'Won' : 'Lost' }}
                  </a>
                </li>
              }
            </ol>
          </section>
        }
        <section [class]="styles.panel">
          <h2 [class]="styles.heading">Keys</h2>
          <dl [class]="styles.grid">
            @for (key of keys; track key[0]) {
              <dt [class]="styles.key">{{ key[0] }}</dt>
              <dd [class]="styles.muted">{{ key[1] }}</dd>
            }
          </dl>
        </section>
      </aside>

      <div [class]="styles.boards">
        @for (seat of seats(); track seat) {
          <section [class]="styles.board" [attr.aria-label]="nameOf(seat) + '\\'s board'">
            <h2 [class]="styles.name">
              <app-player-name
                [username]="nameOf(seat)"
                [plain]="!replay().file.seats[seat]?.registered"
              />
            </h2>
            <div #stage [class]="styles.stage">
              @if (problem(); as text) {
                <p [class]="styles.problem" role="alert">{{ text }}</p>
              } @else if (banners()[$index]; as text) {
                <p [class]="styles.banner">{{ text }}</p>
              }
            </div>
          </section>
        }
      </div>

      <aside [class]="styles.stats" aria-label="Stats">
        <section [class]="styles.panel">
          <h2 [class]="styles.heading">Stats</h2>
          <dl [class]="styles.grid">
            @for (stat of stats(); track stat.label) {
              <dt [class]="styles.muted">{{ stat.label }}</dt>
              <dd [class]="styles.value">{{ stat.value }}</dd>
            }
          </dl>
        </section>
      </aside>

      <footer [class]="styles.controls">
        <div [class]="styles.bar">
          <button
            type="button"
            appButton
            size="sm"
            [disabled]="player() === null"
            (click)="act((player, now) => player.toggle(now))"
          >
            {{ playing() ? 'Pause' : 'Play' }}
          </button>
          <button
            type="button"
            appButton
            tone="ghost"
            size="sm"
            aria-label="Previous shot or garbage"
            [disabled]="player() === null"
            (click)="act((player, now) => player.skip(-1, now))"
          >
            ←
          </button>
          <button
            type="button"
            appButton
            tone="ghost"
            size="sm"
            aria-label="Next shot or garbage"
            [disabled]="player() === null"
            (click)="act((player, now) => player.skip(1, now))"
          >
            →
          </button>
          <span [class]="styles.time">{{ time() }}</span>
          <app-speed-slider [speed]="speed()" (speedChange)="setSpeed($event)" />
        </div>
        @if (player(); as shown) {
          <app-rate-graph
            [shots]="shown.watched.shots"
            [landings]="shown.watched.landings"
            [koAt]="shown.knockedOutAt"
            [duration]="shown.duration"
            [t]="t()"
            (seek)="act((player, now) => player.seek($event, now))"
          />
        }
      </footer>
    </main>
  `,
})
export class ReplayView {
  readonly replay = input.required<LoadedReplay>();
  // Where to start, in ms
  readonly startAt = input(0);

  private readonly router = inject(Router);
  private readonly audio = inject(AudioService);
  private readonly settingsStore = inject(SettingsStore);
  private readonly stages = viewChildren<ElementRef<HTMLElement>>('stage');

  protected readonly keys = KEYS;
  protected readonly player = signal<ReplayPlayer | null>(null);
  protected readonly problem = signal<string | null>(null);
  protected readonly t = signal(0);
  protected readonly playing = signal(false);
  protected readonly speed = signal(1);
  protected readonly stats = signal<StatRow[]>([]);
  protected readonly banners = signal<readonly (string | null)[]>([], { equal: sameItems });

  // The watched board first
  protected readonly seats = computed(() => {
    const { file, seat } = this.replay();
    const others = file.seats.map((_, i) => i).filter((i) => i !== seat);
    return [seat, ...others].slice(0, MAX_BOARDS);
  });
  protected readonly watched = computed(() => {
    const { file, seat } = this.replay();
    return file.seats[seat] ?? { username: 'Player', registered: false };
  });
  protected readonly modeName = computed(() => GAME_MODE_NAMES[this.replay().file.mode]);
  protected readonly playedAt = computed(() =>
    new Date(this.replay().file.playedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  );
  protected readonly shareTitle = computed(
    () => `${this.watched().username} playing ${this.modeName()} on blubb.io`,
  );
  protected readonly exitLink = computed(() => {
    const { username, registered } = this.watched();
    return registered ? ['/u', username] : ['/'];
  });
  protected readonly time = computed(
    () =>
      `${formatGameTime(this.t())} / ${formatGameTime(this.player()?.duration ?? this.replay().file.duration)}`,
  );

  protected readonly modeColors = {
    sprint: css({ color: 'mode.sprint' }),
    versus: css({ color: 'mode.rooms' }),
  };
  protected readonly styles = {
    root: css({
      display: 'grid',
      // Narrow screens scroll, with the boards a screen high and the sides below.
      gridTemplateColumns: {
        base: 'minmax(0, 1fr)',
        lg: 'token(sizes.sidebar) minmax(0, 1fr) token(sizes.sidebar)',
      },
      gridTemplateRows: {
        base: 'auto token(sizes.dialogMax) auto auto auto',
        lg: 'auto minmax(0, 1fr) auto',
      },
      gridTemplateAreas: {
        base: '"header" "boards" "controls" "stats" "series"',
        lg: '"header header header" "series boards stats" "controls controls controls"',
      },
      gap: 'section',
      minH: 'screen',
      h: { lg: 'screen' },
      px: 'section',
      paddingBlockEnd: 'section',
      // Clear of the player badge in the top corner
      paddingBlockStart: '64',
    }),
    header: css({
      gridArea: 'header',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      gap: 'stack',
    }),
    title: css({ textStyle: 'heading.screen' }),
    actions: css({ flex: '1', display: 'flex', justifyContent: 'flex-end', gap: 'field' }),
    series: css({
      gridArea: 'series',
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      minH: '0',
      overflowY: 'auto',
    }),
    stats: css({
      gridArea: 'stats',
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      minH: '0',
      overflowY: 'auto',
    }),
    panel: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    heading: css({ textStyle: 'body.label' }),
    games: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    game: css({ textStyle: 'body.default', color: 'fg.muted', _hover: { color: 'fg.default' } }),
    current: css({ textStyle: 'body.label', color: 'fg.default' }),
    grid: css({
      display: 'grid',
      gridTemplateColumns: 'auto auto',
      columnGap: 'stack',
      rowGap: 'field',
      textStyle: 'body.small',
    }),
    key: css({ fontWeight: 'bold', whiteSpace: 'nowrap' }),
    muted: css({ layerStyle: 'muted' }),
    value: css({ textAlign: 'end', fontVariantNumeric: 'tabular-nums' }),
    boards: css({
      gridArea: 'boards',
      display: 'grid',
      gridAutoFlow: 'column',
      gridAutoColumns: 'minmax(0, 1fr)',
      gap: 'section',
      minH: '0',
    }),
    board: css({ display: 'flex', flexDir: 'column', gap: 'field', minH: '0' }),
    name: css({ textStyle: 'body.label' }),
    stage: css({ pos: 'relative', flex: '1', minH: '0', overflow: 'hidden' }),
    banner: css({
      pos: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      textStyle: 'heading.hero',
      pointerEvents: 'none',
    }),
    problem: css({
      pos: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      p: 'section',
      textAlign: 'center',
      textStyle: 'body.default',
      color: 'status.error',
    }),
    controls: css({ gridArea: 'controls', display: 'flex', flexDir: 'column', gap: 'stack' }),
    bar: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    time: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
  };

  constructor() {
    let destroyed = false;
    let stop: (() => void) | undefined;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      stop?.();
    });

    afterNextRender(async () => {
      const { file } = this.replay();
      const engine = await loadReplayEngine(file.rulesVersion);
      if (destroyed) return;
      if (!engine) {
        this.problem.set(
          `This replay was played under rules version ${file.rulesVersion}, which this version of blubb.io can't play.`,
        );
        return;
      }
      try {
        const stages = this.stages().map((stage) => stage.nativeElement);
        const renderers = await Promise.all(
          stages.map((stage) => engine.BoardRenderer.create(stage, readPalette(stage))),
        );
        if (destroyed) {
          for (const renderer of renderers) renderer.destroy();
          return;
        }
        const boards = this.seats().map((seat) => seatReplay(file, seat));
        const player = new ReplayPlayer(engine, boards, this.startAt());
        stop = this.run(player, renderers);
      } catch {
        this.problem.set("This replay can't be played: its file is damaged.");
      }
    });
  }

  protected nameOf(seat: number): string {
    return this.replay().file.seats[seat]?.username ?? 'Player';
  }

  protected act(change: (player: ReplayPlayer, now: number) => void): void {
    const player = this.player();
    if (player) change(player, performance.now());
  }

  protected setSpeed(speed: number): void {
    this.act((player, now) => player.setSpeed(speed, now));
  }

  protected download(): void {
    const { file, seat } = this.replay();
    void downloadReplay(file, seat);
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTyping(event.target) || document.querySelector('[aria-modal="true"]') !== null) return;
    if (this.settingsStore.settings().controls.back.includes(event.code)) {
      // After the other listeners: an open menu takes the key for itself.
      setTimeout(() => {
        if (event.defaultPrevented) return;
        this.audio.play('menuBack');
        void this.router.navigate(this.exitLink());
      });
      return;
    }
    const change = this.keyAction(event);
    if (!change) return;
    event.preventDefault();
    this.act(change);
  }

  private keyAction(event: KeyboardEvent): ((player: ReplayPlayer, now: number) => void) | null {
    // By the character: < and > sit on different keys in different layouts.
    if (event.key === '<' || event.key === '>') {
      const faster = event.key === '>';
      return (player, now) => {
        const next = faster
          ? SPEEDS.find((speed) => speed > player.speed)
          : SPEEDS.findLast((speed) => speed < player.speed);
        player.setSpeed(next ?? player.speed, now);
      };
    }
    const digit = /^Digit(\d)$/.exec(event.code)?.[1];
    if (digit !== undefined) {
      return (player, now) => player.seek((player.duration * Number(digit)) / 10, now);
    }
    switch (event.code) {
      case 'Space':
      case 'KeyK':
        return (player, now) => player.toggle(now);
      case 'ArrowLeft':
        return (player, now) => player.skip(-1, now);
      case 'ArrowRight':
        return (player, now) => player.skip(1, now);
      case 'KeyJ':
        return (player, now) => player.seek(player.time(now) - JUMP_MS, now);
      case 'KeyL':
        return (player, now) => player.seek(player.time(now) + JUMP_MS, now);
      case 'Home':
        return (player, now) => player.seek(0, now);
      case 'End':
        return (player, now) => player.seek(player.duration, now);
      default:
        return null;
    }
  }

  private run(player: ReplayPlayer, renderers: Renderer[]): () => void {
    this.player.set(player);
    let frame = 0;
    let shown: GameState | undefined;
    const draw = (now: number): void => {
      const { t, boards, events } = player.frame(now);
      renderers.forEach((renderer, i) => {
        const board = boards[i];
        if (board) renderer.render(board, board.endedAt ?? t, now, events[i] ?? []);
      });
      const watched = boards[0];
      if (watched) {
        if (shown && player.playing && player.speed <= MAX_SOUND_SPEED) {
          for (const sound of eventSounds(events[0] ?? [], shown, watched)) this.audio.play(sound);
        }
        shown = watched;
        this.stats.set(
          statRows(player.stats(watched, t), { versus: this.replay().file.mode === 'versus' }),
        );
      }
      this.t.set(t);
      this.playing.set(player.playing);
      this.speed.set(player.speed);
      this.banners.set(boards.map(bannerOf));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      for (const renderer of renderers) renderer.destroy();
    };
  }
}
