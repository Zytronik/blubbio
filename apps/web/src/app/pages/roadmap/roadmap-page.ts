import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  FEATURE_LIMITS,
  ROADMAP_COLUMNS,
  type FeatureRequest,
  type FeatureStatus,
  onRoadmap,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, link, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { keyed } from '../../core/pending/pending';
import { RoadmapApiService } from '../../core/roadmap/roadmap-api.service';
import { FEATURE_STATUS_NAMES } from '../../core/roadmap/feature-status-names';
import { ticker } from '../../core/time/timers';
import { ToastStore } from '../../core/toasts/toast.store';
import { FormButton } from '../../ui/form-button/form-button';
import { Screen } from '../../ui/screen/screen';
import { type Tab, Tabs } from '../../ui/tabs/tabs';
import { Dialog } from '../../features/dialog/dialog';
import { RequestRow } from './features/request-row/request-row';

type Order = 'top' | 'new';

const MINUTE_MS = 60_000;
const ORDERS: Tab<Order>[] = [
  { id: 'top', label: 'Top' },
  { id: 'new', label: 'New' },
];
const BY_ORDER: Readonly<Record<Order, (a: FeatureRequest, b: FeatureRequest) => number>> = {
  top: (a, b) => b.votes - a.votes || b.createdAt.localeCompare(a.createdAt),
  new: (a, b) => b.createdAt.localeCompare(a.createdAt),
};

@Component({
  selector: 'app-roadmap-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, RequestRow, FormButton, MenuSound, RouterLink, Dialog],
  template: `
    <app-screen title="Roadmap" mode="roadmap" back="/">
      <p [class]="styles.muted">
        What's being built, what's next, and what you'd like to see. Vote for the requests you want
        most.
      </p>

      @if (requests.hasValue()) {
        <section aria-label="Roadmap" [class]="styles.columns">
          @for (column of columns(); track column.status) {
            <div [class]="styles.column" [attr.aria-labelledby]="'roadmap-' + column.status">
              <h2 [id]="'roadmap-' + column.status" [class]="styles.columnTitle">
                {{ column.name }}
              </h2>
              @for (item of column.items; track item.id) {
                <article [class]="styles.card">
                  <span [class]="styles.cardTitle">{{ item.title }}</span>
                  @if (item.description) {
                    <span [class]="styles.muted">{{ item.description }}</span>
                  }
                  @if (item.shippedIn) {
                    <span [class]="styles.muted">
                      {{ item.shippedIn }} ·
                      <a routerLink="/patch-notes" appMenuSound [class]="linkStyles">patch notes</a>
                    </span>
                  } @else {
                    <span [class]="styles.muted">▲ {{ item.votes }}</span>
                  }
                </article>
              } @empty {
                <p [class]="styles.muted">Nothing yet.</p>
              }
            </div>
          }
        </section>

        <section [class]="styles.requests" aria-labelledby="roadmap-requests">
          <div [class]="styles.requestsHead">
            <h2 id="roadmap-requests" [class]="styles.heading">Requests</h2>
            <app-tabs label="Order" [tabs]="orders" [(selected)]="order" />
          </div>

          @if (auth.hasAccount()) {
            <form [class]="styles.form" (submit)="$event.preventDefault(); suggest()">
              <input
                [class]="field"
                aria-label="Title"
                placeholder="Spectator chat in rooms"
                [maxLength]="limits.title.max"
                [value]="title()"
                (input)="title.set(text($event))"
              />
              <input
                [class]="field"
                aria-label="Description"
                placeholder="What it would let you do (optional)"
                [maxLength]="limits.description.max"
                [value]="description()"
                (input)="description.set(text($event))"
              />
              <button
                type="submit"
                appButton
                [disabled]="title().trim().length < limits.title.min"
                [pending]="posting()"
              >
                Suggest
              </button>
            </form>
          } @else {
            <p [class]="styles.muted">Register to suggest features and vote for them.</p>
          }

          @for (request of shown(); track request.id) {
            <app-request-row
              [request]="request"
              [now]="now()"
              [canVote]="auth.hasAccount()"
              [managing]="auth.isAdmin()"
              [pending]="busy() === request.id"
              (voted)="vote(request, $event)"
              (statusChanged)="setStatus(request, $event)"
              (removed)="deleting.set(request)"
            />
          } @empty {
            <p [class]="styles.muted">No requests yet. Be the first to suggest one.</p>
          }
        </section>
      } @else if (requests.error()) {
        <p [class]="styles.muted">The roadmap couldn't load.</p>
      } @else {
        <span [class]="loading" role="status" aria-label="Loading the roadmap"></span>
      }
    </app-screen>

    @let doomed = deleting();
    <app-dialog [open]="doomed !== null" title="Delete request?" (closed)="deleting.set(null)">
      @if (doomed) {
        <p>"{{ doomed.title }}" and its {{ doomed.votes }} votes are deleted for good.</p>
        <div [class]="styles.dialogActions">
          <button type="button" appButton tone="secondary" (click)="deleting.set(null)">
            Cancel
          </button>
          <button type="button" appButton [pending]="busy() === doomed.id" (click)="remove(doomed)">
            Delete
          </button>
        </div>
      }
    </app-dialog>
  `,
})
export class RoadmapPage {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(RoadmapApiService);
  private readonly toasts = inject(ToastStore);

  protected readonly requests = resource({ loader: () => this.api.all() });
  protected readonly order = signal<Order>('top');
  protected readonly title = signal('');
  protected readonly description = signal('');
  protected readonly posting = signal(false);
  protected readonly busy = signal<number | null>(null);
  protected readonly deleting = signal<FeatureRequest | null>(null);
  protected readonly now = ticker(MINUTE_MS, () => Date.now());

  protected readonly orders = ORDERS;
  protected readonly limits = FEATURE_LIMITS;
  protected readonly columns = computed(() =>
    ROADMAP_COLUMNS.map((status) => ({
      status,
      name: FEATURE_STATUS_NAMES[status],
      items: this.all()
        .filter((request) => request.status === status)
        .toSorted(BY_ORDER.top),
    })),
  );
  protected readonly shown = computed(() =>
    this.all()
      .filter((request) => this.auth.isAdmin() || !onRoadmap(request))
      .toSorted(BY_ORDER[this.order()]),
  );

  protected readonly linkStyles = link();
  protected readonly field = inputRecipe();
  protected readonly loading = spinner();
  protected readonly styles = {
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    columns: css({
      display: 'grid',
      gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
      gap: 'stack',
    }),
    column: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    columnTitle: css({ textStyle: 'body.label', color: 'mode.roadmap' }),
    card: css({
      display: 'flex',
      flexDir: 'column',
      gap: '4',
      p: '12',
      bg: 'bg.surface',
      rounded: 'md',
    }),
    cardTitle: css({ textStyle: 'body.default' }),
    requests: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    requestsHead: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'end',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
    heading: css({ textStyle: 'heading.sub' }),
    form: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
    dialogActions: css({ display: 'flex', justifyContent: 'end', gap: 'field' }),
  };

  private readonly all = computed(() => this.requests.value() ?? []);

  protected text(event: Event): string {
    return event.target instanceof HTMLInputElement ? event.target.value : '';
  }

  protected async suggest(): Promise<void> {
    await this.toasts.attempt(
      (on) => this.posting.set(on),
      async () => {
        const posted = await this.api.post({
          title: this.title(),
          description: this.description(),
        });
        this.requests.value.update((all) => [...(all ?? []), posted]);
        this.title.set('');
        this.description.set('');
        this.toasts.success('Thanks! Your request is up for votes.');
      },
      "Your request wasn't posted.",
    );
  }

  protected vote(request: FeatureRequest, wanted: boolean): Promise<boolean> {
    return this.change(request, () => this.api.vote(request.id, wanted));
  }

  protected setStatus(request: FeatureRequest, status: FeatureStatus): Promise<boolean> {
    return this.change(request, () => this.api.setStatus(request.id, status));
  }

  protected async remove(request: FeatureRequest): Promise<void> {
    await this.toasts.attempt(keyed(this.busy, request.id), async () => {
      await this.api.remove(request.id);
      this.requests.value.update((all) => all?.filter(({ id }) => id !== request.id));
      this.deleting.set(null);
    });
  }

  private change(request: FeatureRequest, call: () => Promise<FeatureRequest>): Promise<boolean> {
    return this.toasts.attempt(keyed(this.busy, request.id), async () => {
      const changed = await call();
      this.requests.value.update((all) =>
        all?.map((other) => (other.id === changed.id ? changed : other)),
      );
    });
  }
}
