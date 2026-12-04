import { BadRequestException, Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { GameSettings } from '@blubbio/game';
import {
  GAME_MODES,
  type GameMode,
  type ModeSettings,
  type SprintSeason,
  gameSettingsError,
  sameSettings,
} from '@blubbio/shared';
import { Repository } from 'typeorm';
import { ModeSettingsEntity } from './mode-settings.entity';

function toModeSettings(row: ModeSettingsEntity): ModeSettings {
  const { id, mode, settings, since, savedBy } = row;
  return { id, mode, settings, since: since.toISOString(), savedBy: savedBy?.username ?? null };
}

// The settings every game is played with. The current ones stay in memory, like rooms: one API
// instance, and every game start reads them.
@Injectable()
export class GameSettingsService implements OnModuleInit {
  private readonly current = new Map<GameMode, ModeSettings>();
  // Past versions too: a game may finish after a change, and watchers ask by id.
  private readonly versions = new Map<number, ModeSettings>();

  constructor(
    @InjectRepository(ModeSettingsEntity)
    private readonly modeSettings: Repository<ModeSettingsEntity>,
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

  // The same settings again keep the current version (and the sprint season).
  async save(mode: GameMode, settings: GameSettings, adminId: string): Promise<ModeSettings> {
    const error = gameSettingsError(settings, mode);
    if (error !== null) throw new BadRequestException(error);
    const current = this.currentFor(mode);
    if (sameSettings(settings, current.settings)) return current;
    const { id } = await this.modeSettings.save(
      this.modeSettings.create({ mode, settings, savedById: adminId }),
    );
    const saved = await this.modeSettings.findOneOrFail({
      where: { id },
      relations: { savedBy: true },
    });
    const version = toModeSettings(saved);
    this.keep(version, true);
    return version;
  }

  private keep(settings: ModeSettings, current: boolean): void {
    this.versions.set(settings.id, settings);
    if (current) this.current.set(settings.mode, settings);
  }
}
