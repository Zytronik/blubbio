import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { SUPPORT_EMAIL, normalizeUsername } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { GALAXY_PAGE_STYLES, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { Galaxy } from '../../core/galaxy/galaxy';
import { glide } from '../../core/motion/glide';
import { returnPath } from '../../core/navigation/return-url';
import { Ball } from '../../ui/ball/ball';
import { FormButton } from '../../ui/form-button/form-button';
import { type Tab, Tabs } from '../../ui/tabs/tabs';
import { LoginForm } from './features/login-form/login-form';
import { RegisterForm } from './features/register-form/register-form';

type Way = 'login' | 'register';
type View = 'forgot' | Way;

const VIEWS: readonly View[] = ['forgot', 'login', 'register'];

const away = css.raw({ pos: 'absolute', insetBlockStart: '0', pointerEvents: 'none' });

@Component({
  selector: 'app-welcome-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, FormButton, LoginForm, MenuSound, RegisterForm, Tabs],
  host: { 'data-galaxy': '', '[class]': 'styles.page', '[animate.leave]': 'styles.flyingPast' },
  template: `
    <main [class]="styles.stage">
      <h1 [class]="styles.wordmark" aria-label="blubb.io">blubb</h1>
      <div [class]="styles.io">
        <app-ball>
          <svg:text x="50" y="62" font-size="42" text-anchor="middle" [attr.class]="styles.ioName">
            .io
          </svg:text>
        </app-ball>
      </div>
      <div [class]="styles.tagline">
        <p [class]="styles.headline">A multiplayer bubble-shooter.</p>
        <p [class]="styles.lead">
          Race through Sprint, chase a Highscore, survive the push, or take on players in ranked.
        </p>
      </div>
      <div [class]="styles.side">
        <div data-paper [class]="styles.card">
          <app-tabs
            label="Log in or register"
            [tabs]="tabs"
            [selected]="tab()"
            [disabled]="busy()"
            (selectedChange)="show($event)"
            (reselected)="show(tab())"
          />
          <div #panes tabindex="-1" [class]="styles.panes">
            @switch (view()) {
              @case ('forgot') {
                <div [class]="styles.pane" [animate.enter]="entering()" [animate.leave]="leaving()">
                  <h2 [class]="styles.titleSmall">Forgot your password?</h2>
                  <p [class]="styles.text">
                    Write to
                    <a [href]="mailtoSupport()" appMenuSound [class]="styles.mail">{{
                      supportEmail
                    }}</a>
                    from your account's email address. We'll send you a link to set a new password.
                  </p>
                  <p [class]="styles.text">
                    No email on the account? Tell us anyway, with anything that shows it's yours.
                  </p>
                  <button
                    type="button"
                    appButton
                    tone="secondary"
                    sound="back"
                    (click)="show('login')"
                  >
                    Back
                  </button>
                </div>
              }
              @case ('login') {
                <app-login-form
                  [class]="styles.pane"
                  [animate.enter]="entering()"
                  [animate.leave]="leaving()"
                  [(username)]="username"
                  (forgot)="show('forgot')"
                  (entered)="enter()"
                />
              }
              @case ('register') {
                <app-register-form
                  [class]="styles.pane"
                  [animate.enter]="entering()"
                  [animate.leave]="leaving()"
                  [(username)]="username"
                  (entered)="enter()"
                />
              }
            }
          </div>
        </div>
        <div [class]="styles.guest">
          <div [class]="styles.overTheGalaxy">
            <button
              type="button"
              appButton
              tone="secondary"
              [block]="true"
              [pending]="auth.signingIn() === 'guest'"
              [disabled]="busy()"
              (mousedown)="$event.preventDefault()"
              (click)="playAsGuest()"
            >
              Play as guest
            </button>
          </div>
        </div>
      </div>
    </main>
  `,
})
export class WelcomePage {
  readonly returnUrl = input<string>();
  readonly start = input<string>();

  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  protected readonly tabs: readonly Tab<Way>[] = [
    { id: 'login', label: 'Log in' },
    { id: 'register', label: 'Register' },
  ];
  protected readonly view = linkedSignal<View>(() =>
    this.start() === 'register' ? 'register' : 'login',
  );
  protected readonly tab = computed<Way>(() => (this.view() === 'register' ? 'register' : 'login'));
  protected readonly username = signal('');
  protected readonly busy = computed(() => this.auth.signingIn() !== null);
  protected readonly supportEmail = SUPPORT_EMAIL;

  private readonly slide = signal<'forward' | 'back' | null>(null);
  protected readonly entering = computed(() => {
    const slide = this.slide();
    return slide === null ? '' : this.styles.entering[slide];
  });
  protected readonly leaving = computed(() => this.styles.away[this.slide() ?? 'forward']);
  private readonly panes = viewChild.required<ElementRef<HTMLElement>>('panes');
  private growing: Animation | null = null;

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    wordmark: css({
      textStyle: 'galaxy.wordmark',
      textShadow: 'wordmark',
      animationStyle: 'rise',
      after: 200,
      pos: { _wide: 'absolute' },
      stageX: { _wide: 70 },
      stageY: { _wide: 150 },
      transformOrigin: 'top left',
      transform: 'rotate(-8deg)',
      stagePt: { base: 40, _wide: 0 },
    }),
    io: css({
      pos: 'absolute',
      stageX: { base: 26, _wide: 107 },
      stageY: { base: 164, _wide: 319 },
      stageW: { base: 44, _wide: 74 },
      stageH: { base: 44, _wide: 74 },
      animationStyle: 'pop',
      after: 420,
    }),
    ioName: css({ fill: 'sky.ink', textStyle: 'galaxy.logo' }),
    tagline: css({
      display: { base: 'none', _wide: 'flex' },
      flexDir: 'column',
      gap: '12',
      pos: 'absolute',
      stageX: 90,
      stageY: 560,
      stageW: 520,
      layerStyle: 'overStars',
      transform: 'rotate(-4deg)',
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 330,
    }),
    headline: css({ textStyle: 'galaxy.heading', textWrap: 'balance' }),
    lead: css({ textStyle: 'galaxy.lead', layerStyle: 'muted' }),
    side: css({
      display: 'flex',
      flexDir: 'column',
      gap: '48',
      stageW: { _wide: 520 },
      minH: { _wide: 'stage' },
      stagePt: { base: 40 },
      paddingBlockStart: { _wide: 'cardTop' },
      paddingBlockEnd: { _wide: '8' },
      pos: { _wide: 'relative' },
      stageX: { _wide: 940 },
      rotate: { _wide: '3deg' },
      transformOrigin: 'right token(spacing.cardTop)',
    }),
    card: cx(
      PLANET_COLORS.multiplayer,
      css({
        display: 'flex',
        flexDir: 'column',
        gap: '16',
        py: '32',
        px: { base: '20', _wide: '48' },
        rounded: 'card',
        overflow: 'clip',
        layerStyle: 'planetCard',
        animationStyle: 'glideIn',
        after: 270,
      }),
    ),
    titleSmall: css({ textStyle: 'galaxy.heading' }),
    text: css({ textStyle: 'galaxy.lead' }),
    panes: css({ pos: 'relative', _focusVisible: { ring: 'none' } }),
    pane: css({ display: 'flex', flexDir: 'column', gap: '16', w: 'full' }),
    entering: {
      forward: css({ animation: 'fromRight' }),
      back: css({ animation: 'fromLeft' }),
    },
    away: {
      forward: css(away, { animation: 'toLeft' }),
      back: css(away, { animation: 'toRight' }),
    },
    mail: link({ tone: 'inline' }),
    guest: css({
      px: { _wide: '48' },
      animationStyle: 'glideIn',
      after: 350,
    }),
    overTheGalaxy: css({ bg: 'bg.canvas', rounded: 'full' }),
  };

  constructor() {
    inject(Galaxy).showWhileOpen('welcome');
  }

  protected show(view: View): void {
    if (view === this.view()) return;
    this.letGoOfPanes();
    this.growPanes();
    this.slide.set(VIEWS.indexOf(view) > VIEWS.indexOf(this.view()) ? 'forward' : 'back');
    this.view.set(view);
  }

  private letGoOfPanes(): void {
    const panes = this.panes().nativeElement;
    if (panes.contains(document.activeElement)) panes.focus({ preventScroll: true });
    for (const pane of panes.children) pane.toggleAttribute('inert', true);
  }

  private growPanes(): void {
    const panes = this.panes().nativeElement;
    const from = panes.offsetHeight;
    this.growing?.cancel();
    afterNextRender(
      () => {
        const height = [from, panes.offsetHeight].map((px) => `${px}px`);
        this.growing = glide(panes, { height });
      },
      { injector: this.injector },
    );
  }

  protected mailtoSupport(): string {
    const name = normalizeUsername(this.username());
    const subject = encodeURIComponent(`Password reset for ${name}`.trim());
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}`;
  }

  protected async playAsGuest(): Promise<void> {
    const name = this.username().trim();
    if (await this.auth.playAsGuest({ name: name === '' ? null : name })) await this.enter();
  }

  protected async enter(): Promise<void> {
    await this.router.navigateByUrl(returnPath(this.returnUrl()));
  }
}
