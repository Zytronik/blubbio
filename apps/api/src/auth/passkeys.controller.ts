import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { UsersOnly } from './access.decorators';
import { CurrentUser } from './current-user.decorator';
import { PasskeyAddBody, PasskeyRenameBody } from './dto/passkey.body';
import { PasskeyAddOptionsResponse, PasskeyResponse } from './dto/passkey.response';
import { PasskeysService } from './passkeys.service';

@ApiTags('passkeys')
@Controller('users/me/passkeys')
export class PasskeysController {
  constructor(private readonly passkeys: PasskeysService) {}

  @Get()
  @UsersOnly()
  list(@CurrentUser() user: SessionUser): Promise<PasskeyResponse[]> {
    return this.passkeys.list(user.id);
  }

  @Post('options')
  @HttpCode(200)
  @UsersOnly()
  options(@CurrentUser() user: SessionUser): Promise<PasskeyAddOptionsResponse> {
    return this.passkeys.addOptions(user);
  }

  @Post()
  @UsersOnly()
  @ApiBadRequestResponse({
    description: 'No name, an expired token, or an answer the passkey check refuses',
  })
  @ApiConflictResponse({ description: 'The passkey is added already' })
  add(@CurrentUser() user: SessionUser, @Body() body: PasskeyAddBody): Promise<PasskeyResponse> {
    return this.passkeys.add(user, body);
  }

  @Patch(':id')
  @UsersOnly()
  @ApiBadRequestResponse({ description: 'No name, or one too long' })
  @ApiNotFoundResponse({ description: 'You have no passkey with this id' })
  rename(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: PasskeyRenameBody,
  ): Promise<PasskeyResponse> {
    return this.passkeys.rename(user.id, id, body.name);
  }

  @Delete(':id')
  @HttpCode(204)
  @UsersOnly()
  @ApiNoContentResponse({ description: 'The passkey is removed' })
  @ApiNotFoundResponse({ description: 'You have no passkey with this id' })
  remove(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.passkeys.remove(user.id, id);
  }
}
