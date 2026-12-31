import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { LobbyMode, Room } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { GOES_FIRST } from '../../../../core/galaxy/galaxy-page';
import { fitted } from '../../../../core/galaxy/sky-map';
import { units } from '../../../../core/galaxy/stage';
import { lobbyModeName } from '../../../../core/game/mode-names';
import { copyLink } from '../../../../core/toasts/copy-link';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { FormButton } from '../../../../ui/form-button/form-button';

const NAME_SIZE = { largest: 88, wholeLine: 1500 };

export interface AboutRoom {
  name: string;
  mode: LobbyMode;
  players: number;
  maxPlayers: number;
}

@Component({
  selector: 'app-room-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <p [class]="styles.overline">
      <span [class]="styles.mode">{{ modeName(about().mode) }}</span>
      <span>{{ about().players }} of {{ about().maxPlayers }} players</span>
      @if (hostName(); as name) {
        <span>host {{ name }}</span>
      }
    </p>
    <h1 [class]="styles.name" [style.--name]="nameSize()">{{ about().name }}</h1>
    @if (room(); as room) {
      <div [class]="styles.invite">
        <span>
          {{ room.settings.isPrivate ? 'Private code' : 'Code' }}
          <span [class]="styles.code">{{ room.id }}</span>
        </span>
        <button type="button" appButton tone="secondary" size="sm" (click)="copyInvite(room.id)">
          Copy invite link
        </button>
      </div>
    }
  `,
})
export class RoomTitle {
  readonly about = input.required<AboutRoom>();
  readonly room = input.required<Room | null>();

  private readonly toasts = inject(ToastStore);
  protected readonly modeName = lobbyModeName;
  protected readonly nameSize = computed(() => units(fitted(this.about().name, NAME_SIZE)));
  protected readonly hostName = computed(() => {
    const room = this.room();
    return room?.players.find(({ id }) => id === room.hostId)?.username ?? null;
  });

  protected readonly styles = {
    root: css(GOES_FIRST, {
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-start',
      stageGap: { base: 10, _wide: 12 },
      stagePt: { base: 86, _wide: 0 },
      pos: { _wide: 'absolute' },
      stageX: { _wide: 60 },
      insetBlockStart: { _wide: 'modeTitleTop' },
      stageW: { _wide: 880 },
      transform: { base: 'rotate(-2deg)', _wide: 'rotate(-4deg)' },
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 320,
    }),
    overline: css({
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: '16',
      textStyle: 'galaxy.overline',
      color: 'fg.muted',
    }),
    mode: css({ color: 'fg.default' }),
    name: css({
      textStyle: { base: 'galaxy.heading', _wide: 'galaxy.title' },
      fontSize: { _wide: '[var(--name)]' },
      layerStyle: 'planetTitle',
      overflowWrap: 'anywhere',
      maxW: 'full',
    }),
    invite: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: '16',
      rowGap: '8',
      stagePt: 6,
      textStyle: 'galaxy.label',
    }),
    code: css({ textStyle: 'galaxy.row', letterSpacing: 'wide' }),
  };

  protected copyInvite(roomId: string): Promise<boolean> {
    return copyLink(
      this.toasts,
      `${location.origin}/rooms/${roomId}`,
      'Send it to who should join.',
      `The code is ${roomId}.`,
    );
  }
}
