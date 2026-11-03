import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteUserCommand } from './delete-user.command';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCode } from '../../../../../common/errors/error-code-enum';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';

@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler implements ICommandHandler<DeleteUserCommand, void> {
  constructor(private readonly repository: UserRepositoryPort) {}

  async execute(command: DeleteUserCommand): Promise<void> {
    const { userId } = command;

    const user = await this.repository.findById(userId);

    if (!user) {
      throw new CustomError({
        code: ErrorCode.user_not_found,
        message: 'User not found',
      });
    }

    await this.repository.delete(userId);
  }
}
