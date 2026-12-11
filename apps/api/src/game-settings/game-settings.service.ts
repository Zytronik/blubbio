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
import { In, Repository } from 'typeorm';
import { ModeSettingsEntity } from './mode-settings.entity';
import { SeasonEntity } from './season.entity';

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
    for (const mode of GAME_MODES) {
      const latest = await this.modeSettings.findOne({
        where: { mode },
        relations: { savedBy: true },
        order: { id: 'DESC' },
      });
      if (!latest) throw new Error(`No ${mode} settings: run the migrations.`);
      this.keep(toModeSettings(latest), true);
    }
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
    const current = this.currentFor(mode);
    refuseIfStale([current], basedOn);
    const parsed = parseGameSettings(settings, mode);
    if (!parsed.ok) throw new BadRequestException(parsed.error);
    const [saved] = await this.store([{ ...current, settings: parsed.value }], adminId);
    return saved ?? current;
  }

  async saveGlobal(
    { settings: global, basedOn }: GameSettingsUpdate,
    adminId: string,
  ): Promise<ModeSettings[]> {
    refuseIfStale(this.all(), basedOn);
    const merged = withGlobalEverywhere(global, this.all());
    if (!merged.ok) throw new BadRequestException(`${merged.mode}: ${merged.error}`);
    await this.store(merged.value, adminId);
    return this.all();
  }

  private async store(next: readonly ModeSettings[], adminId: string): Promise<ModeSettings[]> {
    const changed = next.filter(
      ({ mode, settings }) => !sameSettings(settings, this.currentFor(mode).settings),
    );
    if (changed.length === 0) return [];
    const ids = await this.modeSettings.manager.transaction(async (manager) => {
      const rows = await manager.save(
        changed.map(({ mode, seasonId, settings }) =>
          manager.create(ModeSettingsEntity, { mode, seasonId, settings, savedById: adminId }),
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

  private keep(settings: ModeSettings, current: boolean): void {
    this.versions.set(settings.id, settings);
    if (current) this.current.set(settings.mode, settings);
  }
}
