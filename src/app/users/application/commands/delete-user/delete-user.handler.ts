import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteUserCommand } from './delete-user.command';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../../common/errors/error-code-enum';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { PasswordHasherPort } from '../../../domain/ports/password-hasher.port';
import { UnauthorizedException } from '@nestjs/common';

@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler implements ICommandHandler<DeleteUserCommand, void> {
  constructor(
    private readonly repository: UserRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  async execute(command: DeleteUserCommand): Promise<void> {
    const { userId } = command;

    const user = await this.repository.findById(userId);

    if (!user) {
      throw new CustomError({
        code: ErrorCodeEnum.user_not_found,
        message: 'User not found',
      });
    }

    const passwordIsValid = await this.passwordHasher.verify(command.password, user.passwordHash);

    if (!passwordIsValid) throw new UnauthorizedException('Invalid credentials');

    await this.repository.delete(userId);
  }
}
