import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CountryLookup } from '../common/country-lookup';
import { UserEntity } from '../users/user.entity';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AdminAuthGuard, JwtAuthGuard, UserAuthGuard } from './jwt-auth.guard';
import { LoginLimit } from './login-limit';
import { PasskeyEntity } from './passkey.entity';
import { PasskeysController } from './passkeys.controller';
import { PasskeysService } from './passkeys.service';
import { PasswordResetTokenEntity } from './password-reset-token.entity';
import { RefreshTokenEntity } from './refresh-token.entity';
import { TokenService } from './token.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      RefreshTokenEntity,
      PasswordResetTokenEntity,
      PasskeyEntity,
    ]),
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      }),
    }),
  ],
  controllers: [AuthController, PasskeysController],
  providers: [
    AuthService,
    PasskeysService,
    TokenService,
    JwtAuthGuard,
    UserAuthGuard,
    AdminAuthGuard,
    CountryLookup,
    LoginLimit,
  ],
  exports: [TokenService, JwtAuthGuard, UserAuthGuard, AdminAuthGuard],
})
export class AuthModule {}
