import { IsString } from 'class-validator';
import { SoloModeParam } from './solo-leaderboard.query';

export class ProfileModeParams extends SoloModeParam {
  @IsString()
  username: string;
}
