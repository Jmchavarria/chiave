import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateUserCommand } from '../../application/commands/create-user/create-user.command';
import { UserDE } from '../../domain/entities/user.domain-entity';
import { CreateUserHttDto } from './dto/create-user.http-dto';
import { FindUserByIdQuery } from '../../application/queries/find-user-by-id/find-user-by-id.query';
import { JwtAuthGuard } from '../../../auth/infrastructure/http/guards/jwt-auth.guard';
import { CurrentUser } from '../../../auth/decorators/curren-user.decorator';
import { DeleteUserCommand } from '../../application/commands/delete-user/delete-user.command';
import type { Response } from 'express';
import { Public } from '../../../auth/decorators/public.decorator';
import { DeleteUserHttDto } from './dto/delete-user.http-dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: CreateUserHttDto): Promise<UserDE> {
    return this.commandBus.execute<CreateUserCommand, UserDE>(
      new CreateUserCommand(body.name, body.email, body.password),
    );
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number): Promise<UserDE> {
    return this.queryBus.execute<FindUserByIdQuery, UserDE>(new FindUserByIdQuery(id));
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(
    @CurrentUser('sub') userId: number,
    @Res({ passthrough: true }) response: Response,
    @Body() input: DeleteUserHttDto,
  ) {
    await this.commandBus.execute(new DeleteUserCommand(userId, input.password));

    response.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return { message: 'Cuenta eliminada exitosamente' };
  }
}
