import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { type GameSettings, MOD_CONFLICTS, MOD_IDS, type ModId, applyMods } from '@blubbio/game';
import { MOD_NAMES } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { FormButton } from '../../../components/form-button/form-button';

interface ModChoice {
  id: ModId;
  label: string;
  on: boolean;
  // A mod it doesn't go with is on
  blocked: boolean;
}

function multiplier(percent: number): string {
  return `×${percent / 100}`;
}

// The mods a variant offers, each a toggle with its points multiplier
@Component({
  selector: 'app-mod-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <section [class]="styles.root" aria-labelledby="mod-picker">
      <div [class]="styles.header">
        <h2 id="mod-picker" [class]="styles.heading">Mods</h2>
        <span [class]="styles.total" aria-live="polite">Points {{ total() }}</span>
      </div>
      <div [class]="styles.list">
        @for (mod of choices(); track mod.id) {
          <button
            type="button"
            appButton
            size="sm"
            [tone]="mod.on ? 'primary' : 'secondary'"
            [attr.aria-pressed]="mod.on"
            [disabled]="mod.blocked"
            (click)="toggle(mod.id)"
          >
            {{ mod.label }}
          </button>
        }
      </div>
    </section>
  `,
})
export class ModPicker {
  // The variant's settings: the mods it offers and the points they start from
  readonly settings = input.required<GameSettings>();
  readonly selected = model<ModId[]>([]);

  protected readonly choices = computed((): ModChoice[] => {
    const offered = this.settings().mods;
    const selected = this.selected();
    return MOD_IDS.flatMap((id) => {
      const mod = offered[id];
      if (mod === null) return [];
      const blocked = MOD_CONFLICTS.some(
        ([a, b]) => (a === id && selected.includes(b)) || (b === id && selected.includes(a)),
      );
      const label = `${MOD_NAMES[id]} ${multiplier(mod.multiplier)}`;
      return [{ id, label, on: selected.includes(id), blocked }];
    });
  });
  // What the run starts with, as the engine scales it
  protected readonly total = computed(() => {
    const [first] = applyMods(this.settings(), this.selected()).levels;
    return multiplier(first?.scoreMultiplier ?? 100);
  });

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    header: css({ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }),
    heading: css({ textStyle: 'heading.sub' }),
    total: css({ textStyle: 'body.label', color: 'mode.highscore' }),
    list: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
  };

  protected toggle(id: ModId): void {
    this.selected.update((selected) =>
      selected.includes(id) ? selected.filter((mod) => mod !== id) : [...selected, id],
    );
  }
}
