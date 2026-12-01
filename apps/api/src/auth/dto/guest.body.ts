import type { GuestRequest } from '@blubbio/shared';
import { IsOptional } from 'class-validator';
import { IsGuestNameOrEmpty } from '../../common/validators';

export class GuestBody implements GuestRequest {
  /** Becomes `Guest-<name>`; empty or `null` for a random one */
  @IsOptional()
  @IsGuestNameOrEmpty()
  name: string | null;
}
