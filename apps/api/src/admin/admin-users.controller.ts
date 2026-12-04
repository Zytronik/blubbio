import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { AdminOnly } from '../auth/admin-only.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AdminUsersService } from './admin-users.service';
import {
  AdminUserPageResponse,
  AdminUserResponse,
  PasswordResetLinkResponse,
} from './dto/admin-user.response';
import { AdminUsersQueryParams } from './dto/admin-users.query';
import { RoleChangeBody } from './dto/role-change.body';

const ID = new ParseUUIDPipe({ version: '4' });

@ApiTags('admin')
@Controller('admin/users')
@AdminOnly()
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  @ApiBadRequestResponse({ description: 'Search too long or page not a whole number from 1' })
  list(@Query() query: AdminUsersQueryParams): Promise<AdminUserPageResponse> {
    return this.users.list(query);
  }

  @Put(':id/role')
  @ApiBadRequestResponse({ description: 'Unknown role, or taking your own admin role' })
  @ApiNotFoundResponse({ description: 'No such player' })
  setRole(
    @CurrentUser() admin: SessionUser,
    @Param('id', ID) id: string,
    @Body() body: RoleChangeBody,
  ): Promise<AdminUserResponse> {
    return this.users.setRole(admin.id, id, body.role);
  }

  @Put(':id/ban')
  @ApiBadRequestResponse({ description: 'Banning yourself' })
  @ApiNotFoundResponse({ description: 'No such player' })
  ban(@CurrentUser() admin: SessionUser, @Param('id', ID) id: string): Promise<AdminUserResponse> {
    return this.users.ban(admin.id, id);
  }

  @Delete(':id/ban')
  @ApiNotFoundResponse({ description: 'No such player' })
  unban(@Param('id', ID) id: string): Promise<AdminUserResponse> {
    return this.users.unban(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Deleted with their games' })
  @ApiBadRequestResponse({ description: 'Deleting yourself' })
  @ApiNotFoundResponse({ description: 'No such player' })
  remove(@CurrentUser() admin: SessionUser, @Param('id', ID) id: string): Promise<void> {
    return this.users.remove(admin.id, id);
  }

  @Post(':id/reset-link')
  @ApiNotFoundResponse({ description: 'No such player' })
  resetLink(@Param('id', ID) id: string): Promise<PasswordResetLinkResponse> {
    return this.users.resetLink(id);
  }
}
