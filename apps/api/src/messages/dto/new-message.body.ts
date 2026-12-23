import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_PRIORITIES,
  MESSAGE_TITLE_MAX_LENGTH,
  type MessagePriority,
  type NewAdminMessage,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

export class NewMessageBody implements NewAdminMessage {
  @IsString()
  @MaxLength(MESSAGE_TITLE_MAX_LENGTH)
  @Matches(/\S/, { message: 'Write a title first.' })
  title: string;

  @IsString()
  @MaxLength(MESSAGE_MAX_LENGTH)
  @Matches(/\S/, { message: 'Write a message first.' })
  text: string;

  @ApiProperty({
    enum: MESSAGE_PRIORITIES,
    description: 'high also calls players back from another tab, and shows during a game',
  })
  @IsIn(MESSAGE_PRIORITIES)
  priority: MessagePriority;

  @ApiProperty({ type: String, nullable: true, description: 'A username; null is everyone' })
  @ValidateIf(({ to }: NewMessageBody) => to !== null)
  @IsString()
  to: string | null;
}
