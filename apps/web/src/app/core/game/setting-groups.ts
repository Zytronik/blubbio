import { SETTING_FIELDS, SETTING_GROUPS, type SettingField } from '@blubbio/shared';

export interface SettingGroupFields {
  name: string;
  fields: SettingField[];
}

// The shown settings by group, in the order the page lists them; empty groups left out
export function settingGroups(shown: (field: SettingField) => boolean): SettingGroupFields[] {
  return SETTING_GROUPS.map((group) => ({
    name: group,
    fields: SETTING_FIELDS.filter((field) => field.group === group && shown(field)),
  })).filter((group) => group.fields.length > 0);
}
