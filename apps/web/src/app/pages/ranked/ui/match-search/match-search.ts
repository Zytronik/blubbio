import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  forwardRef,
  inject,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { CARD_BUTTON } from '../../../../core/galaxy/galaxy-page';
import { hasLanded } from '../../../../core/galaxy/has-landed';
import { EnterAction } from '../../../../core/navigation/enter-action';
import { RankedStore } from '../../../../core/ranked/ranked.store';

const flowing = css.raw({
  transitionProperty: 'opacity, translate, scale',
  transitionDuration: 'pick',
  transitionTimingFunction: 'glide',
});
const away = css.raw(flowing, { opacity: 'hidden', transitionDuration: 'normal' });
const word = css.raw({ gridArea: '1 / 1' });

const signals = css.raw({ pos: 'absolute', inset: '0', animationStyle: 'rise', after: 520 });
const searching = css.raw({
  pos: 'absolute',
  insetX: '0',
  stageY: { base: -40, _wide: -46 },
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'baseline',
  gap: '8',
  color: 'sky.star',
  textStyle: 'galaxy.intro',
  animationStyle: 'rise',
  after: 520,
});

const signalRing = css.raw({
  pos: 'absolute',
  stageX: { base: 75, _wide: 100 },
  stageY: { base: -38, _wide: -37 },
  stageW: { base: 180, _wide: 190 },
  stageH: { base: 180, _wide: 190 },
  rounded: 'full',
  borderWidth: 'heavy',
  borderStyle: 'solid',
  borderColor: 'sky.star',
  animationStyle: 'signal',
});

@Component({
  selector: 'app-match-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  providers: [{ provide: EnterAction, useExisting: forwardRef(() => MatchSearch) }],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.middle">
      <div aria-hidden="true" [class]="ranked.queued() ? styles.signals : styles.noSignals">
        <div [class]="styles.signal"></div>
        <div [class]="styles.laterSignal"></div>
      </div>
      <p
        [attr.aria-hidden]="!ranked.queued() || null"
        [class]="ranked.queued() ? styles.searching : styles.notSearching"
      >
        <span role="status">searching</span>
        <span role="timer" [class]="styles.waited">{{ waited() }}</span>
      </p>
      <button
        #button
        type="button"
        appMenuSound
        [disabled]="ranked.joining()"
        [attr.aria-busy]="ranked.joining() || null"
        [attr.aria-label]="does()"
        [class]="styles.button"
        (keydown.enter)="onlyOnce($event)"
        (click)="toggle($event)"
      >
        <span [class]="ranked.queued() ? styles.gone : styles.word">{{ way() }}</span>
        <span [class]="ranked.queued() ? styles.word : styles.notYet">{{ LEAVE }}</span>
        @if (ranked.joining()) {
          <span aria-hidden="true" [class]="styles.joining">
            <span [class]="spinnerStyles"></span>
          </span>
        }
      </button>
    </div>
    @if (ranked.status(); as status) {
      <dl [class]="styles.counts">
        <div [class]="styles.count">
          <dt>in queue</dt>
          <dd [class]="styles.number">{{ status.queued }}</dd>
        </div>
        <div [class]="styles.count">
          <dt>playing</dt>
          <dd [class]="styles.number">{{ status.playing }}</dd>
        </div>
      </dl>
    }
  `,
})
export class MatchSearch implements EnterAction {
  protected readonly ranked = inject(RankedStore);
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');

  protected readonly LEAVE = 'leave queue';
  protected readonly way = linkedSignal<boolean, string>({
    source: this.ranked.queued,
    computation: (queued, before) => {
      if (queued && before) return before.value;
      return this.ranked.result() ? 'play again' : 'find a match';
    },
  });
  protected readonly waited = linkedSignal<string | null, string>({
    source: this.ranked.waited,
    computation: (waited, before) => waited ?? before?.value ?? '',
  });
  readonly does = computed(() => (this.ranked.queued() ? this.LEAVE : this.way()));

  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      stageW: { _wide: 480 },
      stageGap: { base: 24, _wide: 22 },
    }),
    middle: css({
      pos: 'relative',
      flexShrink: '0',
      stageW: { base: 330, _wide: 390 },
      stageH: { base: 104, _wide: 116 },
      rotate: '-3deg',
    }),
    button: css(CARD_BUTTON, {
      pos: 'relative',
      w: 'full',
      h: 'full',
      '--pop': { base: 'var(--planet)', _wide: '{colors.sky.ink}' },
      whiteSpace: 'nowrap',
      _hover: { layerStyle: 'planetPopIn' },
      _disabled: { opacity: 'initial', cursor: 'progress' },
    }),
    word: css(word, flowing),
    gone: css(word, away, { translate: '0 -24px' }),
    notYet: css(word, away, { translate: '0 24px' }),
    signals: css(signals, flowing),
    noSignals: css(signals, away, { scale: '0.8' }),
    searching: css(searching, flowing),
    notSearching: css(searching, away, { translate: '0 24px' }),
    waited: css({ textStyle: 'galaxy.section', fontVariantNumeric: 'tabular-nums' }),
    signal: css(signalRing),
    laterSignal: css(signalRing, { after: -1200 }),
    joining: css({
      pos: 'absolute',
      insetBlockEnd: '4',
      animationStyle: 'rise',
      after: 300,
    }),
    counts: css({
      pos: 'relative',
      display: 'flex',
      alignItems: 'center',
      stageGap: { base: 22, _wide: 34 },
      stageH: { base: 56, _wide: 64 },
      stagePs: { base: 22, _wide: 32 },
      stagePe: { base: 22, _wide: 32 },
      rounded: 'full',
      bg: 'bg.canvas',
      color: 'sky.star',
      textStyle: 'galaxy.intro',
      whiteSpace: 'nowrap',
      animationStyle: 'rise',
      after: 600,
    }),
    count: css({
      display: 'flex',
      flexDir: 'row-reverse',
      alignItems: 'baseline',
      gap: '8',
    }),
    number: css({ textStyle: 'galaxy.heading', fontVariantNumeric: 'tabular-nums' }),
  };

  protected onlyOnce(event: Event): void {
    if (event instanceof KeyboardEvent && event.repeat) event.preventDefault();
  }

  protected toggle({ detail: clicksInARow }: MouseEvent): void {
    if (clicksInARow > 1) return;
    if (this.ranked.queued()) this.ranked.leave();
    else void this.ranked.join();
  }

  press(): void {
    const button = this.button()?.nativeElement;
    if (button && hasLanded(button)) button.click();
  }
}
