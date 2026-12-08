import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';

export interface Tab<Id extends string = string> {
  id: Id;
  label: string;
}

@Component({
  selector: 'app-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  template: `
    <div
      role="tablist"
      [attr.aria-label]="label()"
      [attr.aria-busy]="pending() || null"
      [class]="styles.list"
    >
      @for (tab of tabs(); track tab.id; let index = $index) {
        <button
          type="button"
          role="tab"
          appMenuSound
          [id]="'tab-' + tab.id"
          [attr.aria-selected]="tab.id === selected()"
          [tabIndex]="tab.id === selected() ? 0 : -1"
          [disabled]="disabled()"
          [class]="styles.tab"
          (click)="selected.set(tab.id)"
          (keydown.arrowRight)="move(index, 1)"
          (keydown.arrowLeft)="move(index, -1)"
        >
          {{ tab.label }}
          @if (pending() && tab.id === selected()) {
            <span [class]="spinnerStyles" aria-hidden="true"></span>
          }
        </button>
      }
    </div>
  `,
})
export class Tabs<Id extends string = string> {
  readonly tabs = input.required<readonly Tab<Id>[]>();
  readonly selected = model.required<Id>();
  readonly label = input.required<string>();
  readonly disabled = input(false);
  readonly pending = input(false);

  protected readonly spinnerStyles = spinner();

  protected readonly styles = {
    list: css({
      display: 'flex',
      flexWrap: 'wrap',
      gap: 'field',
      borderBlockEndWidth: 'thin',
      borderBlockEndStyle: 'solid',
      borderBlockEndColor: 'border.subtle',
    }),
    tab: css({
      display: 'inline-flex',
      alignItems: 'center',
      gap: 'field',
      py: '8',
      px: '16',
      bg: 'bg.clear',
      color: 'fg.muted',
      textStyle: 'body.label',
      border: 'none',
      borderBlockEndWidth: 'thick',
      borderBlockEndStyle: 'solid',
      borderBlockEndColor: 'border.clear',
      cursor: 'pointer',
      _hover: { color: 'fg.default' },
      _selected: { color: 'fg.default', borderBlockEndColor: 'accent.default' },
      _disabled: { opacity: 'inactive', cursor: 'not-allowed', _hover: { color: 'fg.muted' } },
    }),
  };

  protected move(index: number, step: number): void {
    const tabs = this.tabs();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    if (!next) return;
    this.selected.set(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }
}
