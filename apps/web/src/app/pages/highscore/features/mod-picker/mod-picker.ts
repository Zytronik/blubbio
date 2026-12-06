import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { type GameSettings, MOD_CONFLICTS, MOD_IDS, type ModId, applyMods } from '@blubbio/game';
import { MOD_NAMES } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { type ToggleOption, ToggleGroup } from '../../../../features/toggle-group/toggle-group';

function multiplier(percent: number): string {
  return `×${percent / 100}`;
}

// The mods a variant offers, each a toggle with its points multiplier
@Component({
  selector: 'app-mod-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToggleGroup],
  template: `
    <section [class]="styles.root" aria-labelledby="mod-picker">
      <div [class]="styles.header">
        <h2 id="mod-picker" [class]="styles.heading">Mods</h2>
        <span [class]="styles.total" aria-live="polite">Points {{ total() }}</span>
      </div>
      <app-toggle-group labelledBy="mod-picker" [options]="choices()" (toggled)="toggle($event)" />
    </section>
  `,
})
export class ModPicker {
  // The variant's settings: the mods it offers and the points they start from
  readonly settings = input.required<GameSettings>();
  readonly selected = model<ModId[]>([]);

  protected readonly choices = computed((): ToggleOption<ModId>[] => {
    const offered = this.settings().mods;
    const selected = this.selected();
    return MOD_IDS.flatMap((id) => {
      const mod = offered[id];
      if (mod === null) return [];
      const blocked = MOD_CONFLICTS.some(
        ([a, b]) => (a === id && selected.includes(b)) || (b === id && selected.includes(a)),
      );
      const label = `${MOD_NAMES[id]} ${multiplier(mod.multiplier)}`;
      return [{ id, label, on: selected.includes(id), disabled: blocked }];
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
  };

  protected toggle(id: ModId): void {
    this.selected.update((selected) =>
      selected.includes(id) ? selected.filter((mod) => mod !== id) : [...selected, id],
    );
  }
}
