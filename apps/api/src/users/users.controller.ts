import {
  applyDecorators,
  Controller,
  Delete,
  Get,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PROFILE_IMAGE_MAX_BYTES, type SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { UsersOnly } from '../auth/access.decorators';
import { AccountResponse } from './dto/account.response';
import { UsernameAvailabilityResponse } from './dto/username-availability.response';
import { UsernameQuery } from './dto/username.query';
import type { UploadedImage } from './users.service';
import { UsersService } from './users.service';

function ImageUpload(): ReturnType<typeof applyDecorators> {
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        required: ['file'],
        properties: { file: { type: 'string', format: 'binary' } },
      },
    }),
    ApiBadRequestResponse({ description: 'No file, or not a JPEG, PNG or WebP image' }),
    ApiPayloadTooLargeResponse({ description: 'Over 2 MB' }),
    UseInterceptors(
      FileInterceptor('file', { limits: { fileSize: PROFILE_IMAGE_MAX_BYTES, files: 1 } }),
    ),
  );
}

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('username-available')
  @ApiBadRequestResponse({ description: 'Not a valid username' })
  usernameAvailable(@Query() query: UsernameQuery): Promise<UsernameAvailabilityResponse> {
    return this.users.usernameAvailability(query.username);
  }

  @Get('me')
  @UsersOnly()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  me(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.account(user.id);
  }

  @Put('me/avatar')
  @UsersOnly()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  @ImageUpload()
  setAvatar(
    @CurrentUser() user: SessionUser,
    @UploadedFile() file: UploadedImage | undefined,
  ): Promise<AccountResponse> {
    return this.users.setImage(user.id, 'avatar', file);
  }

  @Delete('me/avatar')
  @UsersOnly()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  removeAvatar(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.removeImage(user.id, 'avatar');
  }

  @Put('me/banner')
  @UsersOnly()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  @ImageUpload()
  setBanner(
    @CurrentUser() user: SessionUser,
    @UploadedFile() file: UploadedImage | undefined,
  ): Promise<AccountResponse> {
    return this.users.setImage(user.id, 'banner', file);
  }

  @Delete('me/banner')
  @UsersOnly()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  removeBanner(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.removeImage(user.id, 'banner');
  }
}
