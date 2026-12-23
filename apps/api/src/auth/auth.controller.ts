import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { clientIp } from '../common/client-ip';
import { CountryLookup } from '../common/country-lookup';
import { AuthService, type IssuedSession } from './auth.service';
import { AuthSessionResponse } from './dto/auth-session.response';
import { GuestBody } from './dto/guest.body';
import { LoginBody } from './dto/login.body';
import { PasskeySignInBody } from './dto/passkey.body';
import { PasskeySignInOptionsResponse } from './dto/passkey.response';
import { PasswordResetCheckBody } from './dto/password-reset-check.body';
import { PasswordResetCheckResponse } from './dto/password-reset-check.response';
import { PasswordResetBody } from './dto/password-reset.body';
import { RegisterBody } from './dto/register.body';
import { LoginLimit } from './login-limit';
import { PasskeysService } from './passkeys.service';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './refresh-cookie';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
    private readonly countries: CountryLookup,
    private readonly passkeys: PasskeysService,
    private readonly loginLimit: LoginLimit,
  ) {}

  @Post('register')
  @ApiBadRequestResponse({ description: 'Invalid username, password or email' })
  @ApiConflictResponse({ description: 'Username or email taken' })
  @ApiUnauthorizedResponse({ description: 'The account changed while signing in' })
  async register(
    @Body() body: RegisterBody,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponse> {
    const country = await this.countries.ofRequest(request);
    return this.issue(await this.auth.register(body, country), response);
  }

  @Post('login')
  @HttpCode(200)
  @ApiBadRequestResponse({ description: 'Username or password missing or too long' })
  @ApiUnauthorizedResponse({ description: 'Wrong username or password' })
  @ApiForbiddenResponse({ description: 'The account is banned' })
  @ApiTooManyRequestsResponse({ description: 'Too many failed logins from this network' })
  async login(
    @Body() body: LoginBody,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponse> {
    const session = await this.loginLimit.run(clientIp(request), () =>
      this.auth.login(body, () => this.countries.ofRequest(request)),
    );
    return this.issue(session, response);
  }

  @Post('passkeys/options')
  @HttpCode(200)
  passkeyOptions(): Promise<PasskeySignInOptionsResponse> {
    return this.passkeys.signInOptions();
  }

  @Post('passkeys/login')
  @HttpCode(200)
  @ApiBadRequestResponse({ description: 'No answer, or the token has expired' })
  @ApiUnauthorizedResponse({
    description: 'The passkey belongs to no account, or failed the check',
  })
  @ApiForbiddenResponse({ description: 'The account is banned' })
  async passkeyLogin(
    @Body() body: PasskeySignInBody,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponse> {
    const session = await this.passkeys.signIn(body, () => this.countries.ofRequest(request));
    return this.issue(session, response);
  }

  @Post('guest')
  @HttpCode(200)
  @ApiBadRequestResponse({ description: 'Invalid guest name' })
  async guest(@Body() body: GuestBody, @Req() request: Request): Promise<AuthSessionResponse> {
    return this.auth.guest(body, await this.countries.ofRequest(request)).session;
  }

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

  @Post('password-reset/check')
  @HttpCode(200)
  @ApiBadRequestResponse({ description: 'Invalid or expired link' })
  checkPasswordReset(@Body() body: PasswordResetCheckBody): Promise<PasswordResetCheckResponse> {
    return this.auth.checkPasswordReset(body.token);
  }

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
