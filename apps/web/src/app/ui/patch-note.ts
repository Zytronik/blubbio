import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PatchNote } from '@blubbio/shared';
import { css } from 'styled-system/css';

/** One release's notes: its version, date and what changed. */
@Component({
  selector: 'app-patch-note',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article [class]="styles.root">
      <header [class]="styles.header">
        <h3 [class]="styles.version">Version {{ note().version }}</h3>
        @if (date(); as date) {
          <time [attr.datetime]="note().date" [class]="styles.date">{{ date }}</time>
        }
      </header>
      @for (section of note().sections; track section.title) {
        <section [class]="styles.section">
          <h4 [class]="styles.title">{{ section.title }}</h4>
          <ul [class]="styles.list">
            @for (entry of section.entries; track $index) {
              <li>{{ entry }}</li>
            }
          </ul>
        </section>
      }
    </article>
  `,
})
export class PatchNoteView {
  readonly note = input.required<PatchNote>();

  protected readonly date = computed(() => {
    const date = this.note().date;
    if (date === null) return null;
    // Noon UTC, so no time zone moves it to another day.
    return new Date(`${date}T12:00:00Z`).toLocaleDateString('en', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  });

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    header: css({ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 'field' }),
    version: css({ textStyle: 'heading.sub' }),
    date: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    section: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    title: css({ textStyle: 'body.label', color: 'accent.default' }),
    list: css({ display: 'flex', flexDir: 'column', gap: 'field', ps: 'stack', listStyle: 'disc' }),
  };
}
