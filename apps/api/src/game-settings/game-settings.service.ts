import {
  BadRequestException,
  ConflictException,
  Injectable,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_MODES,
  type GameMode,
  type GameSettingsUpdate,
  type ModeSettings,
  type Season,
  parseGameSettings,
  sameSettings,
  withGlobalEverywhere,
} from '@blubbio/shared';
import { type EntityManager, In, Repository } from 'typeorm';
import { ModeSettingsEntity } from './mode-settings.entity';
import { SeasonEntity } from './season.entity';

const SAVE_LOCK = 'mode_settings';

function toModeSettings(row: ModeSettingsEntity): ModeSettings {
  const { id, mode, seasonId, settings, since, savedBy } = row;
  return {
    id,
    mode,
    seasonId,
    settings,
    since: since.toISOString(),
    savedBy: savedBy?.username ?? null,
  };
}

function endOf(newestFirst: readonly { since: Date }[], index: number): string | null {
  return newestFirst[index - 1]?.since.toISOString() ?? null;
}

function refuseIfStale(saving: readonly ModeSettings[], basedOn: readonly number[]): void {
  if (saving.every(({ id }) => basedOn.includes(id))) return;
  throw new ConflictException(
    'These settings were saved by someone else since you opened them. Reload to see theirs.',
  );
}

@Injectable()
export class GameSettingsService implements OnModuleInit {
  private readonly current = new Map<GameMode, ModeSettings>();
  private readonly versions = new Map<number, ModeSettings>();

  constructor(
    @InjectRepository(ModeSettingsEntity)
    private readonly modeSettings: Repository<ModeSettingsEntity>,
    @InjectRepository(SeasonEntity)
    private readonly seasonRows: Repository<SeasonEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.reload(this.modeSettings.manager);
  }

  currentFor(mode: GameMode): ModeSettings {
    const settings = this.current.get(mode);
    if (!settings) throw new Error(`No ${mode} settings loaded.`);
    return settings;
  }

  all(): ModeSettings[] {
    return GAME_MODES.map((mode) => this.currentFor(mode));
  }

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

  async seasons(mode: GameMode): Promise<Season[]> {
    const rows = await this.seasonRows.find({ where: { mode }, order: { id: 'DESC' } });
    return rows.map(({ id, name, since }, index) => ({
      id,
      name,
      since: since.toISOString(),
      until: endOf(rows, index),
    }));
  }

  async settingsVersions(mode: GameMode): Promise<Omit<Season, 'name'>[]> {
    const rows = await this.modeSettings.find({
      where: { mode },
      select: { id: true, since: true },
      order: { id: 'DESC' },
    });
    return rows.map(({ id, since }, index) => ({
      id,
      since: since.toISOString(),
      until: endOf(rows, index),
    }));
  }

  async save(
    mode: GameMode,
    { settings, basedOn }: GameSettingsUpdate,
    adminId: string,
  ): Promise<ModeSettings> {
    const parsed = parseGameSettings(settings, mode);
    if (!parsed.ok) throw new BadRequestException(parsed.error);
    const [saved] = await this.store(basedOn, adminId, () => [
      { ...this.currentFor(mode), settings: parsed.value },
    ]);
    return saved ?? this.currentFor(mode);
  }

  async saveGlobal(
    { settings: global, basedOn }: GameSettingsUpdate,
    adminId: string,
  ): Promise<ModeSettings[]> {
    await this.store(basedOn, adminId, () => {
      const merged = withGlobalEverywhere(global, this.all());
      if (!merged.ok) throw new BadRequestException(`${merged.mode}: ${merged.error}`);
      return merged.value;
    });
    return this.all();
  }

  private async store(
    basedOn: readonly number[],
    adminId: string,
    edit: () => readonly ModeSettings[],
  ): Promise<ModeSettings[]> {
    const rows = await this.modeSettings.manager.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [SAVE_LOCK]);
      await this.reload(manager);
      const next = edit();
      refuseIfStale(next, basedOn);
      const changed = next.filter(
        ({ mode, settings }) => !sameSettings(settings, this.currentFor(mode).settings),
      );
      if (changed.length === 0) return [];
      const saved = await manager.save(
        changed.map(({ mode, seasonId, settings }) =>
          manager.create(ModeSettingsEntity, { mode, seasonId, settings, savedById: adminId }),
        ),
      );
      return manager.find(ModeSettingsEntity, {
        where: { id: In(saved.map(({ id }) => id)) },
        relations: { savedBy: true },
        order: { id: 'ASC' },
      });
    });
    const versions = rows.map(toModeSettings);
    for (const version of versions) {
      const now = this.current.get(version.mode);
      this.keep(version, now === undefined || version.id > now.id);
    }
    return versions;
  }

  private async reload(manager: EntityManager): Promise<void> {
    for (const mode of GAME_MODES) {
      const latest = await manager.findOne(ModeSettingsEntity, {
        where: { mode },
        relations: { savedBy: true },
        order: { id: 'DESC' },
      });
      if (!latest) throw new Error(`No ${mode} settings: run the migrations.`);
      this.keep(toModeSettings(latest), true);
    }
  }

  private keep(settings: ModeSettings, current: boolean): void {
    this.versions.set(settings.id, settings);
    if (current) this.current.set(settings.mode, settings);
  }
}
