import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import type { GameSettings } from '@blubbio/game';
import { type SettingEntry, type SettingField, settingEntry, withSetting } from '@blubbio/shared';
import { css } from 'styled-system/css';
import type { SettingGroupFields } from '../../core/game/setting-groups';
import { SettingEditor } from '../setting-editor/setting-editor';

// The given settings by group, each with its editor
@Component({
  selector: 'app-settings-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingEditor],
  host: { '[class]': 'styles.root' },
  template: `
    @for (group of groups(); track group.name) {
      <fieldset [class]="styles.group">
        <legend [class]="styles.heading">{{ group.name }}</legend>
        @for (field of group.fields; track field.key) {
          <app-setting-editor
            [field]="field"
            [entry]="entryOf(field)"
            (changed)="set(field, $event)"
          />
        }
      </fieldset>
    }
  `,
})
export class SettingsForm {
  readonly groups = input.required<SettingGroupFields[]>();
  readonly settings = model.required<GameSettings>();

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'section' }),
    group: css({ display: 'flex', flexDir: 'column', minW: '0', p: '0', borderWidth: '0' }),
    heading: css({ textStyle: 'heading.sub' }),
  };

  protected entryOf(field: SettingField): SettingEntry {
    return settingEntry(this.settings(), field);
  }

  protected set(field: SettingField, value: unknown): void {
    this.settings.update((settings) => withSetting(settings, field.key, value));
  }
}
