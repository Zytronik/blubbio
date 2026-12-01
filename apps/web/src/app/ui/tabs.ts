import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { css } from 'styled-system/css';

export interface Tab {
  id: string;
  label: string;
}

/** A row of tabs; the page shows the selected one's content. Arrow keys move between them. */
@Component({
  selector: 'app-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="tablist" [attr.aria-label]="label()" [class]="styles.list">
      @for (tab of tabs(); track tab.id; let index = $index) {
        <button
          type="button"
          role="tab"
          [id]="'tab-' + tab.id"
          [attr.aria-selected]="tab.id === selected()"
          [tabIndex]="tab.id === selected() ? 0 : -1"
          [class]="styles.tab"
          (click)="selected.set(tab.id)"
          (keydown.arrowRight)="move(index, 1)"
          (keydown.arrowLeft)="move(index, -1)"
        >
          {{ tab.label }}
        </button>
      }
    </div>
  `,
})
export class Tabs {
  readonly tabs = input.required<Tab[]>();
  readonly selected = model.required<string>();
  /** What the tabs switch between, for screen readers */
  readonly label = input.required<string>();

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
