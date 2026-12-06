import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { ActiveGameService } from '../../core/game/active-game.service';
import { Dialog } from '../../ui/dialog/dialog';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-leave-game-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormButton],
  template: `
    @let question = activeGame.question();
    <app-dialog
      [open]="question !== null"
      title="Leave the game?"
      (closed)="activeGame.reply(false)"
    >
      <p [class]="styles.text">{{ question }}</p>
      <div [class]="styles.actions">
        <button type="button" appButton tone="secondary" (click)="activeGame.reply(false)">
          Stay
        </button>
        <button type="button" appButton (click)="activeGame.reply(true)">Leave</button>
      </div>
    </app-dialog>
  `,
})
export class LeaveGameDialog {
  protected readonly activeGame = inject(ActiveGameService);
  protected readonly styles = {
    text: css({ textStyle: 'body.default' }),
    actions: css({ display: 'flex', justifyContent: 'flex-end', gap: 'field' }),
  };
}
