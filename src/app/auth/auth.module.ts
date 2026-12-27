import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../common/common.module';
import { UsersModule } from '../users/users.module';
import { LoginUserHandler } from './application/commands/login-user/login-user.handler';
import { LogoutUserHandler } from './application/commands/logout-user/logout-user.handler';
import { RefreshTokensHandler } from './application/commands/refresh-token/refresh-tokens.handler';
import { VerifyAndActivateUserHandler } from './application/commands/verify-and-activate-user/verify-and-activate-user.handler';
import { GetCurrentUserHandler } from './application/queries/get-current-user.ts/get-current-user.handler';
import { RefreshTokenRepositoryPort } from './domain/ports/refresh-token-repository.port';
import { TokenServicePort } from './domain/ports/token-service.port';
import { AuthController } from './infrastructure/http/auth.controller';
import { RefreshTokenOrmEntity } from './infrastructure/persistence/orm/refresh-token.orm-entity';
import { TypeOrmRefreshTokenRepository } from './infrastructure/persistence/typeorm-refresh-token.repository';
import { JwtTokenService } from './infrastructure/security/jwt-token-service';
import { JwtStrategy } from './infrastructure/strategies/jwt.strategy';
import { VerificationTokenModule } from '../verification-token/verification-token.module';
import { ForgotPasswordHandler } from './application/commands/forgot-password/forgot-password.handler';
import { ResetPasswordHandler } from './application/commands/reset-password/reset-password.handler';
@Module({
  imports: [
    ConfigModule,
    CqrsModule,
    forwardRef(() => UsersModule),
    CommonModule,
    VerificationTokenModule,
    TypeOrmModule.forFeature([RefreshTokenOrmEntity]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: '15m',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    JwtStrategy,
    LoginUserHandler,
    RefreshTokensHandler,
    LogoutUserHandler,
    GetCurrentUserHandler,
    TypeOrmRefreshTokenRepository,
    VerifyAndActivateUserHandler,
    ForgotPasswordHandler,
    ResetPasswordHandler,
    {
      provide: RefreshTokenRepositoryPort,
      useClass: TypeOrmRefreshTokenRepository,
    },
    {
      provide: TokenServicePort,
      useClass: JwtTokenService,
    },
  ],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}
