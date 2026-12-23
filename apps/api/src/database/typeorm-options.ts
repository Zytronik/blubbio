import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { PasskeyEntity } from '../auth/passkey.entity';
import { PasswordResetTokenEntity } from '../auth/password-reset-token.entity';
import { RefreshTokenEntity } from '../auth/refresh-token.entity';
import { ModeSettingsEntity } from '../game-settings/mode-settings.entity';
import { SeasonEntity } from '../game-settings/season.entity';
import { FriendshipEntity } from '../friends/friendship.entity';
import { GameEntity } from '../games/game.entity';
import { NewsEntity } from '../games/news.entity';
import { SoloBestEntity } from '../games/solo-best.entity';
import { ReplayEntity } from '../games/replay.entity';
import { MessageEntity } from '../messages/message.entity';
import { RankedRatingEntity } from '../ranked/ranked-rating.entity';
import { UserEntity } from '../users/user.entity';
import { FeatureRequestEntity } from '../roadmap/feature-request.entity';
import { FeatureVoteEntity } from '../roadmap/feature-vote.entity';

const ENTITIES: NonNullable<DataSourceOptions['entities']> = [
  UserEntity,
  RefreshTokenEntity,
  PasswordResetTokenEntity,
  PasskeyEntity,
  GameEntity,
  SoloBestEntity,
  ReplayEntity,
  ModeSettingsEntity,
  SeasonEntity,
  FriendshipEntity,
  NewsEntity,
  RankedRatingEntity,
  FeatureRequestEntity,
  FeatureVoteEntity,
  MessageEntity,
];

export function typeOrmOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: [join(__dirname, 'migrations', __filename.endsWith('.ts') ? '*.ts' : '*.js')],
    synchronize: false,
  };
}
