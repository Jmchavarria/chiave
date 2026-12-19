import { CommandHandler, ICommandHandler, CommandBus } from '@nestjs/cqrs';
import { CreateUserCommand } from './create-user.command';
import { UserDE } from '../../../domain/entities/user.domain-entity';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { PasswordHasherPort } from '../../../domain/ports/password-hasher.port';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../../common/errors/error-code-enum';
import { CreateVerificationTokenCommand } from '../../../../verification-token/application/commands/create-verification-token/create-verification-token.command';
import { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';

@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand, UserDE> {
  constructor(
    private readonly repository: UserRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly commandBus: CommandBus,
  ) {}

  async execute(command: CreateUserCommand): Promise<UserDE> {
    const existingUser = await this.repository.findByEmail(command.email);

    if (existingUser) {
      throw new CustomError({
        code: ErrorCodeEnum.user_already_exist,
        message: 'user_already_exist',
      });
    }

    const passwordHash = await this.passwordHasher.hash(command.password);

    const user = UserDE.create({
      name: command.name,
      email: command.email,
      passwordHash,
      status: 'PENDING_VERIFICATION',
      emailVerifiedAt: null,
    });

    const savedUser = await this.repository.save(user);

    await this.commandBus.execute(
      new CreateVerificationTokenCommand(
        savedUser.id,
        VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
        savedUser.email,
        savedUser.name,
      ),
    );

    return savedUser;
  }
}
