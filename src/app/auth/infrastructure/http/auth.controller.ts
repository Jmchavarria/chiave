import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { LoginUserCommand } from '../../application/commands/login-user/login-user.command';
import { LoginUserResult } from '../../application/commands/login-user/login-user.handler';
import { LogoutUserCommand } from '../../application/commands/logout-user/logout-user.command';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LoginHttpDto } from './dto/login.http-dto';
import { RefreshTokensCommand } from '../../application/commands/refresh-token/refresh-tokens.command';
import { RefreshTokensResult } from '../../application/commands/refresh-token/refresh-tokens.handler';
import { GetCurrentUserQuery } from '../../application/queries/get-current-user.ts/get-current-user.query';
import { UserDE } from '../../../users/domain/entities/user.domain-entity';
import { verifyAndActivateUserCommand } from '../../application/commands/verify-and-activate-user/verify-and-activate-user.command';
import type { Response } from 'express';
import { CurrentUser } from '../../decorators/curren-user.decorator';
import { ForgotPasswordCommand } from '../../application/commands/forgot-password/forgot-password.command';
import { ForgotPasswordHttpDto } from './dto/forgot-password.http-dto';
import { Logger } from '@nestjs/common';
import { VerifyEmailHttpDto } from './dto/verify-email.http-dto';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}
  private readonly logger = new Logger(AuthController.name);
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginHttpDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{
    accessToken: string;
    user: { id: number; name: string; email: string };
  }> {
    const result = await this.commandBus.execute<LoginUserCommand, LoginUserResult>(
      new LoginUserCommand(body.email, body.password),
    );

    const {
      authSession: { accessToken, refreshToken },
      user,
    } = result;

    response.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request & { cookies: { refreshToken?: string } },
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found in cookies');
    }

    const result = await this.commandBus.execute<RefreshTokensCommand, RefreshTokensResult>(
      new RefreshTokensCommand(refreshToken),
    );

    const { accessToken, refreshToken: nextRefreshToken } = result;

    response.cookie('refreshToken', nextRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      accessToken,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() req: Request & { cookies: { refreshToken?: string } },
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      try {
        await this.commandBus.execute(new LogoutUserCommand(refreshToken));
      } catch (error) {
        this.logger.error(
          'No se pudo revocar el token en la BD durante el logout',
          error instanceof Error ? error.stack : String(error),
        );
      }
    }

    response.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getCurrentUser(@CurrentUser('sub') userId: number): Promise<UserDE> {
    return this.queryBus.execute<GetCurrentUserQuery, UserDE>(new GetCurrentUserQuery(userId));
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() dto: VerifyEmailHttpDto): Promise<void> {
    await this.commandBus.execute(
      new verifyAndActivateUserCommand(dto.userId, dto.token, dto.purpose),
    );
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async forgotPassword(@Body() input: ForgotPasswordHttpDto): Promise<{ message: string }> {
    return this.commandBus.execute(new ForgotPasswordCommand(input.email));
  }
}
