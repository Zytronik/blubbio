import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  FEATURE_LIMITS,
  ROADMAP_COLUMNS,
  type FeatureRequest,
  type FeatureStatus,
  onRoadmap,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { link, listItem, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { checkForm, required, rule } from '../../core/forms/validators';
import { flag, keyed } from '../../core/pending/pending';
import { RoadmapApiService } from '../../core/roadmap/roadmap-api.service';
import { FEATURE_STATUS_NAMES } from '../../core/roadmap/feature-status-names';
import { ticker } from '../../core/time/timers';
import { ToastStore } from '../../core/toasts/toast.store';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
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
  imports: [
    Screen,
    Tabs,
    RequestRow,
    FormButton,
    FormField,
    FieldControl,
    ReactiveFormsModule,
    MenuSound,
    RouterLink,
    Dialog,
  ],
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
                <article [class]="card">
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
            <form [formGroup]="form" [class]="styles.form" (ngSubmit)="suggest()">
              <app-form-field label="Title">
                <input
                  appFieldControl
                  formControlName="title"
                  placeholder="Spectator chat in rooms"
                  [maxlength]="limits.title.max"
                />
              </app-form-field>
              <app-form-field label="Description" hint="What it would let you do. Optional.">
                <input
                  appFieldControl
                  formControlName="description"
                  [maxlength]="limits.description.max"
                />
              </app-form-field>
              <div>
                <button type="submit" appButton [pending]="posting()">Suggest</button>
              </div>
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
  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        required('Give your idea a title.'),
        rule<string>(
          (title) => title.trim().length >= FEATURE_LIMITS.title.min,
          `A title has at least ${FEATURE_LIMITS.title.min} characters.`,
        ),
      ],
    }),
    description: new FormControl('', { nonNullable: true }),
  });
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
  protected readonly card = listItem({ layout: 'column' });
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
    form: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    dialogActions: css({ display: 'flex', justifyContent: 'end', gap: 'field' }),
  };

  private readonly all = computed(() => this.requests.value() ?? []);

  protected async suggest(): Promise<void> {
    if (!checkForm(this.form)) return;
    await this.toasts.attempt(
      flag(this.posting),
      async () => {
        const posted = await this.api.post(this.form.getRawValue());
        this.requests.value.update((all) => [...(all ?? []), posted]);
        this.form.reset();
        this.toasts.success({
          icon: 'check',
          title: 'Thanks for your request!',
          text: "It's up for votes now.",
        });
      },
      "Your request wasn't posted",
    );
  }

  protected vote(request: FeatureRequest, wanted: boolean): Promise<boolean> {
    return this.change(request, () => this.api.vote(request.id, wanted), "Your vote wasn't saved");
  }

  protected setStatus(request: FeatureRequest, status: FeatureStatus): Promise<boolean> {
    return this.change(
      request,
      () => this.api.setStatus(request.id, status),
      "The status wasn't changed",
    );
  }

  protected async remove(request: FeatureRequest): Promise<void> {
    await this.toasts.attempt(
      keyed(this.busy, request.id),
      async () => {
        await this.api.remove(request.id);
        this.requests.value.update((all) => all?.filter(({ id }) => id !== request.id));
        this.deleting.set(null);
      },
      "The request wasn't deleted",
    );
  }

  private change(
    request: FeatureRequest,
    call: () => Promise<FeatureRequest>,
    failed: string,
  ): Promise<boolean> {
    return this.toasts.attempt(
      keyed(this.busy, request.id),
      async () => {
        const changed = await call();
        this.requests.value.update((all) =>
          all?.map((other) => (other.id === changed.id ? changed : other)),
        );
      },
      failed,
    );
  }
}
