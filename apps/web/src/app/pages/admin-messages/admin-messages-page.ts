import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_TITLE_MAX_LENGTH,
  type MessagePriority,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { checkForm, required } from '../../core/forms/validators';
import { flag } from '../../core/pending/pending';
import { ToastStore } from '../../core/toasts/toast.store';
import { type ToggleOption, ToggleGroup } from '../../features/toggle-group/toggle-group';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { Screen } from '../../ui/screen/screen';

type Audience = 'player' | 'everyone';

const AUDIENCES: Readonly<Record<Audience, string>> = {
  player: 'One player',
  everyone: 'Everyone',
};
const PRIORITIES: Readonly<Record<MessagePriority, { label: string; hint: string }>> = {
  normal: {
    label: 'Normal',
    hint: 'Shows for a few seconds, after the game for who is playing. Use High for what nobody may miss.',
  },
  high: {
    label: 'High',
    hint: 'Shows even during a game, and calls back who is in another tab.',
  },
};

@Component({
  selector: 'app-admin-messages-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldControl, FormButton, FormField, ReactiveFormsModule, Screen, ToggleGroup],
  template: `
    <app-screen title="Messages" back="/admin">
      <p [class]="styles.muted">Only players and guests who are online get it.</p>
      <form [class]="styles.form" (submit)="$event.preventDefault(); send()">
        <div [class]="styles.choice">
          <span id="message-audience" [class]="styles.label">To</span>
          <app-toggle-group
            labelledBy="message-audience"
            [options]="audiences()"
            (toggled)="audience.set($event)"
          />
        </div>
        @if (audience() === 'player') {
          <app-form-field label="Username">
            <input appFieldControl [formControl]="player" autocomplete="off" />
          </app-form-field>
        }
        <div [class]="styles.choice">
          <span id="message-priority" [class]="styles.label">Priority</span>
          <app-toggle-group
            labelledBy="message-priority"
            [options]="priorities()"
            (toggled)="priority.set($event)"
          />
          <span [class]="styles.muted">{{ hint() }}</span>
        </div>
        <app-form-field label="Title">
          <input
            appFieldControl
            [formControl]="title"
            [maxlength]="maxLength.title"
            autocomplete="off"
          />
        </app-form-field>
        <app-form-field label="Message">
          <input
            appFieldControl
            [formControl]="text"
            [maxlength]="maxLength.text"
            autocomplete="off"
          />
        </app-form-field>
        <div>
          <button type="submit" appButton [pending]="sending()">
            {{ audience() === 'everyone' ? 'Send to everyone' : 'Send' }}
          </button>
        </div>
      </form>
    </app-screen>
  `,
})
export class AdminMessagesPage implements OnInit {
  readonly to = input<string>();

  private readonly api = inject(AdminApiService);
  private readonly toasts = inject(ToastStore);

  protected readonly audience = signal<Audience>('player');
  protected readonly priority = signal<MessagePriority>('normal');
  protected readonly sending = signal(false);
  protected readonly title = new FormControl('', {
    nonNullable: true,
    validators: required('Write a title first.'),
  });
  protected readonly text = new FormControl('', {
    nonNullable: true,
    validators: required('Write a message first.'),
  });
  protected readonly player = new FormControl('', {
    nonNullable: true,
    validators: required('Who is it for?'),
  });

  protected readonly audiences = computed(() => [
    this.option('player', AUDIENCES.player, this.audience()),
    this.option('everyone', AUDIENCES.everyone, this.audience()),
  ]);
  protected readonly priorities = computed(() => [
    this.option('normal', PRIORITIES.normal.label, this.priority()),
    this.option('high', PRIORITIES.high.label, this.priority()),
  ]);
  protected readonly hint = computed(() => PRIORITIES[this.priority()].hint);
  protected readonly maxLength = { title: MESSAGE_TITLE_MAX_LENGTH, text: MESSAGE_MAX_LENGTH };
  protected readonly styles = {
    form: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    choice: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    label: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  ngOnInit(): void {
    this.player.setValue(this.to() ?? '');
  }

  private option<Id extends string>(id: Id, label: string, chosen: Id): ToggleOption<Id> {
    return { id, label, on: id === chosen, disabled: false };
  }

  protected async send(): Promise<void> {
    const to = this.audience() === 'everyone' ? null : this.player.value.trim();
    const ready = [this.title, this.text, ...(to === null ? [] : [this.player])].map(checkForm);
    if (ready.includes(false)) return;
    await this.toasts.attempt(
      flag(this.sending),
      async () => {
        await this.api.sendMessage({
          title: this.title.value,
          text: this.text.value,
          priority: this.priority(),
          to,
        });
        this.title.reset();
        this.text.reset();
        this.toasts.success({
          icon: 'message',
          title: 'Message sent',
          text:
            to === null ? 'It went to everyone online.' : `It went to ${to}, if they're online.`,
        });
      },
      "Your message wasn't sent",
    );
  }
}
