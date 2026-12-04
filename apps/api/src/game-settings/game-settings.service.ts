import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_MODES,
  type AdminGameConfig,
  type GameConfig,
  type GameMode,
  type ModeSettings,
  type SprintSeason,
  resolveMode,
  sameSettings,
} from '@blubbio/shared';
import { Repository } from 'typeorm';
import { GameConfigEntity } from './game-config.entity';
import { ModeSettingsEntity } from './mode-settings.entity';

function toModeSettings({ id, mode, settings, since }: ModeSettingsEntity): ModeSettings {
  return { id, mode, settings, since: since.toISOString() };
}

// The settings every game is played with. The current ones stay in memory, like rooms: one API
// instance, and every game start reads them.
@Injectable()
export class GameSettingsService implements OnModuleInit {
  private config: GameConfigEntity | null = null;
  private readonly current = new Map<GameMode, ModeSettings>();
  // Past versions too: a game may finish after a change, and watchers ask by id.
  private readonly versions = new Map<number, ModeSettings>();

  constructor(
    @InjectRepository(GameConfigEntity)
    private readonly configs: Repository<GameConfigEntity>,
    @InjectRepository(ModeSettingsEntity)
    private readonly modeSettings: Repository<ModeSettingsEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    this.config = await this.configs.findOne({
      where: {},
      relations: { savedBy: true },
      order: { id: 'DESC' },
    });
    for (const mode of GAME_MODES) {
      const latest = await this.modeSettings.findOne({ where: { mode }, order: { id: 'DESC' } });
      if (!latest) throw new Error(`No ${mode} settings: run the migrations.`);
      this.keep(toModeSettings(latest), true);
    }
  }

  currentFor(mode: GameMode): ModeSettings {
    const settings = this.current.get(mode);
    if (!settings) throw new Error(`No ${mode} settings loaded.`);
    return settings;
  }

  // Without the database: the current versions and those asked for since the start.
  known(id: number, mode: GameMode): ModeSettings | null {
    const known = this.versions.get(id);
    return known?.mode === mode ? known : null;
  }

  async find(id: number, mode: GameMode): Promise<ModeSettings | null> {
    const known = this.known(id, mode);
    if (known) return known;
    const row = await this.modeSettings.findOneBy({ id, mode });
    if (!row) return null;
    const found = toModeSettings(row);
    this.keep(found, false);
    return found;
  }

  // Newest first; each lasts until the next one starts.
  async seasons(mode: GameMode): Promise<SprintSeason[]> {
    const rows = await this.modeSettings.find({
      where: { mode },
      select: { id: true, since: true },
      order: { id: 'DESC' },
    });
    return rows.map(({ id, since }, index) => ({
      id,
      since: since.toISOString(),
      until: rows[index - 1]?.since.toISOString() ?? null,
    }));
  }

  admin(): AdminGameConfig {
    if (!this.config) throw new Error('No game config loaded.');
    const { config, savedAt, savedBy } = this.config;
    return {
      config,
      current: GAME_MODES.map((mode) => this.currentFor(mode)),
      savedAt: savedAt.toISOString(),
      savedBy: savedBy?.username ?? null,
    };
  }

  // A mode gets a new version only when what it plays changes.
  async save(config: GameConfig, adminId: string): Promise<AdminGameConfig> {
    const changed = GAME_MODES.flatMap((mode) => {
      const settings = resolveMode(config, mode);
      return sameSettings(settings, this.currentFor(mode).settings) ? [] : [{ mode, settings }];
    });
    const { saved, added } = await this.configs.manager.transaction(async (manager) => ({
      saved: await manager.save(manager.create(GameConfigEntity, { config, savedById: adminId })),
      added: await manager.save(changed.map((row) => manager.create(ModeSettingsEntity, row))),
    }));
    for (const row of added) this.keep(toModeSettings(row), true);
    this.config = await this.configs.findOneOrFail({
      where: { id: saved.id },
      relations: { savedBy: true },
    });
    return this.admin();
  }

  private keep(settings: ModeSettings, current: boolean): void {
    this.versions.set(settings.id, settings);
    if (current) this.current.set(settings.mode, settings);
  }
}
