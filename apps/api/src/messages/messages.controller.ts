import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { AdminOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { NewMessageBody } from './dto/new-message.body';
import { MessagesService } from './messages.service';

@ApiTags('admin')
@Controller('admin/messages')
@AdminOnly()
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Post()
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Sent' })
  @ApiBadRequestResponse({
    description: 'No title or text, one of them too long, no priority, or no recipient',
  })
  @ApiNotFoundResponse({ description: 'No such player' })
  send(@CurrentUser() admin: SessionUser, @Body() body: NewMessageBody): Promise<void> {
    return this.messages.send(admin.id, body);
  }
}
