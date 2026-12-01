import {
  applyDecorators,
  Controller,
  Delete,
  Get,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiForbiddenResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PROFILE_IMAGE_MAX_BYTES, type SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserAuthGuard } from '../auth/jwt-auth.guard';
import { AccountResponse } from './dto/account.response';
import { UsernameAvailabilityResponse } from './dto/username-availability.response';
import { UsernameQuery } from './dto/username.query';
import type { UploadedImage } from './users.service';
import { UsersService } from './users.service';

/** Registered players only */
function ForUsers(): ReturnType<typeof applyDecorators> {
  return applyDecorators(
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Not logged in' }),
    ApiForbiddenResponse({ description: 'Guests have no account' }),
    UseGuards(UserAuthGuard),
  );
}

/** One image in the multipart field `file` */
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

  /** Whether a username can still be registered: the welcome screen asks before login or sign-up. */
  @Get('username-available')
  @ApiBadRequestResponse({ description: 'Not a valid username' })
  usernameAvailable(@Query() query: UsernameQuery): Promise<UsernameAvailabilityResponse> {
    return this.users.usernameAvailability(query.username);
  }

  /** The logged-in player's account. */
  @Get('me')
  @ForUsers()
  me(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.account(user.id);
  }

  /** Sets the profile picture: JPEG, PNG or WebP, up to 2 MB. Returns the account. */
  @Put('me/avatar')
  @ForUsers()
  @ImageUpload()
  setAvatar(
    @CurrentUser() user: SessionUser,
    @UploadedFile() file: UploadedImage | undefined,
  ): Promise<AccountResponse> {
    return this.users.setImage(user.id, 'avatar', file);
  }

  /** Removes the profile picture. Returns the account. */
  @Delete('me/avatar')
  @ForUsers()
  removeAvatar(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.removeImage(user.id, 'avatar');
  }

  /** Sets the profile banner: JPEG, PNG or WebP, up to 2 MB. Returns the account. */
  @Put('me/banner')
  @ForUsers()
  @ImageUpload()
  setBanner(
    @CurrentUser() user: SessionUser,
    @UploadedFile() file: UploadedImage | undefined,
  ): Promise<AccountResponse> {
    return this.users.setImage(user.id, 'banner', file);
  }

  /** Removes the profile banner. Returns the account. */
  @Delete('me/banner')
  @ForUsers()
  removeBanner(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.removeImage(user.id, 'banner');
  }
}
