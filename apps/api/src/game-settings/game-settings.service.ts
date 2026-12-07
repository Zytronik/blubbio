import { BadRequestException, Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_MODES,
  MODE_VARIANTS,
  type GameMode,
  type ModeSettings,
  type Season,
  type Variant,
  defaultVariant,
  isVariantOf,
  parseGameSettings,
  sameSettings,
  withGlobalEverywhere,
} from '@blubbio/shared';
import { In, Repository } from 'typeorm';
import { ModeSettingsEntity } from './mode-settings.entity';

function toModeSettings(row: ModeSettingsEntity): ModeSettings {
  const { id, mode, variant, settings, since, savedBy } = row;
  return {
    id,
    mode,
    variant,
    settings,
    since: since.toISOString(),
    savedBy: savedBy?.username ?? null,
  };
}

function key(mode: GameMode, variant: Variant): string {
  return `${mode}:${variant}`;
}

// The settings every game is played with. The current ones stay in memory, like rooms: one API
// instance, and every game start reads them.
@Injectable()
export class GameSettingsService implements OnModuleInit {
  // By mode and variant
  private readonly current = new Map<string, ModeSettings>();
  // Past versions too: a game may finish after a change, and watchers ask by id.
  private readonly versions = new Map<number, ModeSettings>();

  constructor(
    @InjectRepository(ModeSettingsEntity)
    private readonly modeSettings: Repository<ModeSettingsEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const mode of GAME_MODES) {
      for (const variant of MODE_VARIANTS[mode]) {
        const latest = await this.modeSettings.findOne({
          where: { mode, variant },
          relations: { savedBy: true },
          order: { id: 'DESC' },
        });
        if (!latest) throw new Error(`No ${mode} ${variant} settings: run the migrations.`);
        this.keep(toModeSettings(latest), true);
      }
    }
  }

  // The mode's default variant when none is given
  currentFor(mode: GameMode, variant?: Variant): ModeSettings {
    const chosen = this.variantOf(mode, variant);
    const settings = this.current.get(key(mode, chosen));
    if (!settings) throw new Error(`No ${mode} ${chosen} settings loaded.`);
    return settings;
  }

  all(): ModeSettings[] {
    return GAME_MODES.flatMap((mode) =>
      MODE_VARIANTS[mode].map((variant) => this.currentFor(mode, variant)),
    );
  }

  // Without the database: the current versions and those asked for since the start.
  known(id: number, mode: GameMode): ModeSettings | null {
    const known = this.versions.get(id);
    return known?.mode === mode ? known : null;
  }

  async find(id: number, mode: GameMode): Promise<ModeSettings | null> {
    const known = this.known(id, mode);
    if (known) return known;
    const row = await this.modeSettings.findOne({
      where: { id, mode },
      relations: { savedBy: true },
    });
    if (!row) return null;
    const found = toModeSettings(row);
    this.keep(found, false);
    return found;
  }

  // Newest first; each lasts until the next one starts.
  async seasons(mode: GameMode, variant?: Variant): Promise<Season[]> {
    const rows = await this.modeSettings.find({
      where: { mode, variant: this.variantOf(mode, variant) },
      select: { id: true, since: true },
      order: { id: 'DESC' },
    });
    return rows.map(({ id, since }, index) => ({
      id,
      since: since.toISOString(),
      until: rows[index - 1]?.since.toISOString() ?? null,
    }));
  }

  // The same settings again keep the current version (and the season).
  async save(
    mode: GameMode,
    variant: Variant,
    settings: unknown,
    adminId: string,
  ): Promise<ModeSettings> {
    const current = this.currentFor(mode, variant);
    const parsed = parseGameSettings(settings, mode);
    if (!parsed.ok) throw new BadRequestException(parsed.error);
    const [saved] = await this.store([{ ...current, settings: parsed.value }], adminId);
    return saved ?? current;
  }

  // Into every variant or none: a value one of them can't play saves none.
  async saveGlobal(global: unknown, adminId: string): Promise<ModeSettings[]> {
    const merged = withGlobalEverywhere(global, this.all());
    if (!merged.ok) {
      const { mode, variant } = merged.variant;
      throw new BadRequestException(`${mode} ${variant}: ${merged.error}`);
    }
    await this.store(merged.value, adminId);
    return this.all();
  }

  // A new version of each variant whose settings changed, in one transaction
  private async store(next: readonly ModeSettings[], adminId: string): Promise<ModeSettings[]> {
    const changed = next.filter(
      ({ mode, variant, settings }) =>
        !sameSettings(settings, this.currentFor(mode, variant).settings),
    );
    if (changed.length === 0) return [];
    const ids = await this.modeSettings.manager.transaction(async (manager) => {
      const rows = await manager.save(
        changed.map(({ mode, variant, settings }) =>
          manager.create(ModeSettingsEntity, { mode, variant, settings, savedById: adminId }),
        ),
      );
      return rows.map(({ id }) => id);
    });
    const rows = await this.modeSettings.find({
      where: { id: In(ids) },
      relations: { savedBy: true },
      order: { id: 'ASC' },
    });
    const versions = rows.map(toModeSettings);
    for (const version of versions) this.keep(version, true);
    return versions;
  }

  private variantOf(mode: GameMode, variant: Variant | undefined): Variant {
    if (variant === undefined) return defaultVariant(mode);
    if (!isVariantOf(mode, variant)) {
      throw new BadRequestException(`${mode} has no variant "${variant}".`);
    }
    return variant;
  }

  private keep(settings: ModeSettings, current: boolean): void {
    this.versions.set(settings.id, settings);
    if (current) this.current.set(key(settings.mode, settings.variant), settings);
  }
}
