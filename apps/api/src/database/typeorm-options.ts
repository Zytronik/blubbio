import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { PasswordResetTokenEntity } from '../auth/password-reset-token.entity';
import { RefreshTokenEntity } from '../auth/refresh-token.entity';
import { ModeSettingsEntity } from '../game-settings/mode-settings.entity';
import { FriendshipEntity } from '../friends/friendship.entity';
import { GameEntity } from '../games/game.entity';
import { NewsEntity } from '../games/news.entity';
import { SoloBestEntity } from '../games/solo-best.entity';
import { ReplayEntity } from '../games/replay.entity';
import { RankedRatingEntity } from '../ranked/ranked-rating.entity';
import { UserEntity } from '../users/user.entity';

const ENTITIES: NonNullable<DataSourceOptions['entities']> = [
  UserEntity,
  RefreshTokenEntity,
  PasswordResetTokenEntity,
  GameEntity,
  SoloBestEntity,
  ReplayEntity,
  ModeSettingsEntity,
  FriendshipEntity,
  NewsEntity,
  RankedRatingEntity,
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
