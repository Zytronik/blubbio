import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService, type IssuedSession } from './auth.service';
import { AuthSessionResponse } from './dto/auth-session.response';
import { GuestBody } from './dto/guest.body';
import { LoginBody } from './dto/login.body';
import { PasswordResetCheckBody } from './dto/password-reset-check.body';
import { PasswordResetCheckResponse } from './dto/password-reset-check.response';
import { PasswordResetBody } from './dto/password-reset.body';
import { RegisterBody } from './dto/register.body';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './refresh-cookie';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  /** Creates the account and logs in: sets the refresh token cookie. */
  @Post('register')
  @ApiBadRequestResponse({ description: 'Invalid username, password or email' })
  @ApiConflictResponse({ description: 'Username or email taken' })
  async register(
    @Body() body: RegisterBody,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponse> {
    return this.issue(await this.auth.register(body), response);
  }

  /** Sets the refresh token cookie. */
  @Post('login')
  @HttpCode(200)
  @ApiUnauthorizedResponse({ description: 'Wrong username or password' })
  async login(
    @Body() body: LoginBody,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponse> {
    return this.issue(await this.auth.login(body), response);
  }

  /** A guest session: an access token for 12 hours, no cookie, nothing stored. */
  @Post('guest')
  @HttpCode(200)
  @ApiBadRequestResponse({ description: 'Invalid guest name' })
  guest(@Body() body: GuestBody): AuthSessionResponse {
    return this.auth.guest(body).session;
  }

  /** New access token from the refresh token cookie, which is rotated. Users only. */
  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth()
  @ApiUnauthorizedResponse({ description: 'No valid session' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponse> {
    const refreshToken = readRefreshCookie(request);
    try {
      if (refreshToken === null) throw new UnauthorizedException('Not logged in.');
      return this.issue(await this.auth.refresh(refreshToken), response);
    } catch (error: unknown) {
      clearRefreshCookie(response, this.config);
      throw error;
    }
  }

  /** Ends this device's session. */
  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth()
  @ApiNoContentResponse()
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const refreshToken = readRefreshCookie(request);
    if (refreshToken !== null) await this.auth.logout(refreshToken);
    clearRefreshCookie(response, this.config);
  }

  /** Whether a reset link still works, and whose password it resets. */
  @Post('password-reset/check')
  @HttpCode(200)
  @ApiBadRequestResponse({ description: 'Invalid or expired link' })
  checkPasswordReset(@Body() body: PasswordResetCheckBody): Promise<PasswordResetCheckResponse> {
    return this.auth.checkPasswordReset(body.token);
  }

  /** Sets a new password with a reset link; logs out every device. */
  @Post('password-reset')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Invalid or expired link' })
  resetPassword(@Body() body: PasswordResetBody): Promise<void> {
    return this.auth.resetPassword(body);
  }

  private issue(issued: IssuedSession, response: Response): AuthSessionResponse {
    if (issued.refreshToken !== null) setRefreshCookie(response, issued.refreshToken, this.config);
    return issued.session;
  }
}
