import type { GuestRequest } from '@blubbio/shared';
import { IsOptional } from 'class-validator';
import { IsGuestNameOrEmpty } from '../../common/validators';

export class GuestBody implements GuestRequest {
  @IsOptional()
  @IsGuestNameOrEmpty()
  name: string | null;
}
