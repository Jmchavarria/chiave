import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { FindVerificationTokenCommand } from './find-verification-token.query';
import { VerificationTokenPort } from '../../../domain/ports/verification-token.port';
import { VerificationTokenDE } from '../../../domain/entities/verification-token.doman-entity';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../../common/errors/error-code-enum';

@CommandHandler(FindVerificationTokenCommand)
export class FindVerificationTokenHandler implements ICommandHandler<
  FindVerificationTokenCommand,
  VerificationTokenDE
> {
  constructor(private readonly repository: VerificationTokenPort) {}
  async execute(command: FindVerificationTokenCommand): Promise<VerificationTokenDE> {
    const token = await this.repository.findByTokenHash(command.tokenHash, command.purpose);

    if (!token)
      throw new CustomError({
        code: ErrorCodeEnum.verification_token_does_not_exist,
        message: 'Verification token does not exist',
        statusCode: 404,
      });

    return token;
  }
}
