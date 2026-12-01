import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { css } from 'styled-system/css';
import { setting } from 'styled-system/recipes';
import { FormButton } from './form-button';

/** An image with a preview, to upload, replace or remove. Checking the file is up to the page. */
@Component({
  selector: 'app-image-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.text">
      <span [class]="styles.label">{{ label() }}</span>
      @if (hint()) {
        <span [class]="styles.hint">{{ hint() }}</span>
      }
      @if (url(); as url) {
        <img [src]="url" alt="" [class]="previews[shape()]" />
      } @else {
        <div [class]="empties[shape()]" aria-hidden="true"></div>
      }
    </div>
    <div [class]="styles.control">
      <input
        #picker
        type="file"
        [accept]="accept()"
        [class]="hidden"
        (change)="pick(picker)"
      />
      <button type="button" appButton size="sm" [pending]="pending()" (click)="picker.click()">
        {{ url() ? 'Change' : 'Upload' }}
      </button>
      @if (url()) {
        <button
          type="button"
          appButton
          tone="ghost"
          size="sm"
          [disabled]="pending()"
          (click)="removed.emit()"
        >
          Remove
        </button>
      }
    </div>
  `,
})
export class ImageField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly url = input<string | null>(null);
  readonly shape = input<'round' | 'wide'>('round');
  /** File types the picker offers, e.g. `image/png,image/jpeg` */
  readonly accept = input('image/*');
  /** While an upload or removal runs */
  readonly pending = input(false);
  readonly picked = output<File>();
  readonly removed = output();

  protected readonly styles = setting();
  protected readonly hidden = css({ srOnly: true });
  protected readonly previews = {
    round: css({ w: 'avatar', h: 'avatar', rounded: 'full', objectFit: 'cover' }),
    wide: css({ w: 'full', aspectRatio: 'banner', rounded: 'md', objectFit: 'cover' }),
  };
  protected readonly empties = {
    round: css({ w: 'avatar', h: 'avatar', rounded: 'full', bg: 'bg.raised' }),
    wide: css({ w: 'full', aspectRatio: 'banner', rounded: 'md', bg: 'bg.raised' }),
  };

  protected pick(picker: HTMLInputElement): void {
    const file = picker.files?.[0];
    // Cleared, so picking the same file again still reports it.
    picker.value = '';
    if (file) this.picked.emit(file);
  }
}
