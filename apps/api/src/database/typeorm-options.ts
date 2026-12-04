import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { PasswordResetTokenEntity } from '../auth/password-reset-token.entity';
import { RefreshTokenEntity } from '../auth/refresh-token.entity';
import { GameConfigEntity } from '../game-settings/game-config.entity';
import { ModeSettingsEntity } from '../game-settings/mode-settings.entity';
import { GameEntity } from '../games/game.entity';
import { SprintBestEntity } from '../games/sprint-best.entity';
import { ReplayEntity } from '../games/replay.entity';
import { UserEntity } from '../users/user.entity';

const ENTITIES: NonNullable<DataSourceOptions['entities']> = [
  UserEntity,
  RefreshTokenEntity,
  PasswordResetTokenEntity,
  GameEntity,
  SprintBestEntity,
  ReplayEntity,
  GameConfigEntity,
  ModeSettingsEntity,
];

export function typeOrmOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    // .ts when the CLI runs through ts-node, .js in the build.
    migrations: [join(__dirname, 'migrations', __filename.endsWith('.ts') ? '*.ts' : '*.js')],
    synchronize: false,
  };
}
