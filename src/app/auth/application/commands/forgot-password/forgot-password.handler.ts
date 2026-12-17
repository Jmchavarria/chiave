import { CommandBus, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ForgotPasswordCommand } from './forgot-password.command';
import { CreateVerificationTokenCommand } from '../../../../verification-token/application/commands/create-verification-token/create-verification-token.command';
import { UserRepositoryPort } from '../../../../users/domain/ports/user-repository.port';
import { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';

@CommandHandler(ForgotPasswordCommand)
export class ForgotPasswordHandler implements ICommandHandler<ForgotPasswordCommand> {
  constructor(
    private readonly userRepositoryPort: UserRepositoryPort,
    private readonly commandBus: CommandBus,
  ) {}

  async execute(command: ForgotPasswordCommand): Promise<{ message: string }> {
    const user = await this.userRepositoryPort.findByEmail(command.email);

    if (user) {
      await this.commandBus.execute(
        new CreateVerificationTokenCommand(
          user.id,
          VerificationTokenPurposeEnum.PASSWORD_RESET,
          user.email,
          user.name,
        ),
      );
    }

    return {
      message: 'If that email is registered, we have sent password reset instructions.',
    };
  }
}
