import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import { modal } from 'styled-system/recipes';
import { holdFocus } from '../../core/navigation/hold-focus';
import { whenPressedBeside } from '../../core/navigation/press-beside';
import { FormButton } from '../../ui/form-button/form-button';

const NORMAL = modal();
const WIDE = modal({ wide: true });

let nextDialogId = 0;

@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: {
    '[class]': 'styles().backdrop',
    '[animate.leave]': 'leaving',
    '[attr.title]': 'null',
    '(document:keydown.escape)': 'close($event)',
  },
  template: `
    <div
      #panel
      [class]="styles().content"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      [attr.aria-labelledby]="titleId"
    >
      <div [class]="styles().header">
        <h2 [id]="titleId" [class]="styles().title">{{ title() }}</h2>
        <button
          type="button"
          appButton
          tone="ghost"
          size="sm"
          aria-label="Close"
          (click)="closed.emit()"
        >
          &times;
        </button>
      </div>
      <div [class]="styles().body"><ng-content /></div>
    </div>
  `,
})
export class Dialog {
  readonly title = input.required<string>();
  readonly wide = input(false);
  readonly closed = output();

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  protected readonly leaving = css({ animation: 'fadeOutSlow', pointerEvents: 'none' });
  protected readonly styles = computed(() => (this.wide() ? WIDE : NORMAL));
  protected readonly titleId = `dialog-${nextDialogId++}`;

  constructor() {
    holdFocus(() => this.panel().nativeElement);
    whenPressedBeside(() => this.closed.emit());
  }

  protected close(event: Event): void {
    if (event instanceof KeyboardEvent && event.repeat) return;
    event.preventDefault();
    this.closed.emit();
  }
}
