import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import type { EditKind, GameEdit } from '@blubbio/game';
import { css } from 'styled-system/css';
import { type DevtoolsBoard, DevtoolsLink } from '../../core/devtools/devtools-link';
import { bubbleColors } from '../../core/game/palette';
import { keyed } from '../../core/pending/pending';
import { SettingsStore } from '../../core/settings/settings.store';
import { ticker } from '../../core/time/timers';
import { ToastStore } from '../../core/toasts/toast.store';
import { Screen } from '../../ui/screen/screen';
import { Tabs } from '../../ui/tabs/tabs';
import { BoardInspector } from './features/board-inspector/board-inspector';

const REFRESH_MS = 250;

@Component({
  selector: 'app-devtools-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, BoardInspector],
  template: `
    <app-screen title="Devtools" mode="reading">
      @if (game(); as shown) {
        @if (games().length > 1) {
          <app-tabs label="Watched games" [tabs]="tabs()" [(selected)]="selected" />
        } @else {
          <p [class]="styles.muted">{{ shown.title }}</p>
        }
        <div [class]="styles.boards">
          @for (board of shown.boards; track board.player) {
            <app-board-inspector
              [board]="board"
              [colors]="colors()"
              [pending]="editing()"
              (edit)="edit(board, $event)"
            />
          }
        </div>
      } @else {
        <p [class]="styles.muted">
          Watch a game in another tab, as an admin: it shows up here, live, and you can change it.
        </p>
      }
    </app-screen>
  `,
})
export class DevtoolsPage {
  private readonly link = inject(DevtoolsLink);
  private readonly toasts = inject(ToastStore);
  private readonly settings = inject(SettingsStore);
  private readonly now = ticker(REFRESH_MS);

  protected readonly editing = signal<EditKind | null>(null);
  protected readonly games = computed(() => this.link.games(this.now()));
  protected readonly tabs = computed(() =>
    this.games().map((game) => ({ id: game.id, label: game.title })),
  );
  protected readonly selected = linkedSignal<string[], string>({
    source: () => this.games().map((game) => game.id),
    computation: (ids, previous) =>
      previous && ids.includes(previous.value) ? previous.value : (ids[0] ?? ''),
  });
  protected readonly game = computed(
    () => this.games().find((game) => game.id === this.selected()) ?? this.games()[0] ?? null,
  );
  protected readonly colors = computed(() =>
    bubbleColors(document.documentElement, this.settings.settings().bubbles),
  );
  protected readonly styles = {
    boards: css({ display: 'grid', gridTemplateColumns: '1fr', gap: 'stack' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  constructor() {
    this.link.announce();
  }

  protected edit(board: DevtoolsBoard, edit: GameEdit): void {
    void this.toasts.attempt(
      keyed(this.editing, edit.kind),
      async () => {
        const result = await this.link.edit(board.target, edit);
        if (!result.ok) throw new Error(result.error);
      },
      "The edit didn't go through.",
    );
  }
}
