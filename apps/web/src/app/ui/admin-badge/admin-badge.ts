import { ChangeDetectionStrategy, Component } from '@angular/core';
import { css } from 'styled-system/css';

@Component({
  selector: 'app-admin-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'style' },
  template: `Admin`,
})
export class AdminBadge {
  protected readonly style = css({
    px: '12',
    rounded: 'full',
    bg: 'moon.admin',
    color: 'sky.ink',
    textStyle: 'galaxy.overline',
  });
}
