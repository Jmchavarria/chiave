import { CommandBus, CommandHandler, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import { ForgotPasswordCommand } from './forgot-password.command';
import { CreateVerificationTokenCommand } from '../../../../verification-token/application/commands/create-verification-token/create-verification-token.command';
import { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';
import { FindUserByEmailQuery } from '../../../../users/application/queries/find-user-by-email/find-user-by-email.query';
import { UserDE } from '../../../../users/domain/entities/user.domain-entity';

@CommandHandler(ForgotPasswordCommand)
export class ForgotPasswordHandler implements ICommandHandler<ForgotPasswordCommand> {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly querybus: QueryBus,
  ) {}

  async execute(command: ForgotPasswordCommand): Promise<{ message: string }> {
    const user = await this.querybus.execute<FindUserByEmailQuery, UserDE>(
      new FindUserByEmailQuery(command.email),
    );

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
