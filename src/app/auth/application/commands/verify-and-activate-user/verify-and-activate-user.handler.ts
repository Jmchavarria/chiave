import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCode } from '../../../../../common/errors/error-code-enum';
import { verifyAndActivateUserCommand } from './verify-and-activate-user.command';
import { VerificationTokenPort } from '../../../../verification-token/domain/ports/verification-token.port';
import { TokenHasherPort } from '../../../../verification-token/domain/ports/token-hasher.port';
import { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';

@CommandHandler(verifyAndActivateUserCommand)
export class VerifyAndActivateUserHandler implements ICommandHandler<
  verifyAndActivateUserCommand,
  void
> {
  constructor(
    private readonly verificationTokenPort: VerificationTokenPort,
    private readonly tokenHasherPort: TokenHasherPort,
  ) {}

  async execute(command: verifyAndActivateUserCommand): Promise<void> {
    if (!command.token) {
      throw new CustomError({
        message: 'El token de verificación es obligatorio.',
        code: ErrorCode.invalid_verification_email,
      });
    }

    const tokenHash = this.tokenHasherPort.hash(command.token);

    const verificationToken = await this.verificationTokenPort.findByTokenHash(
      tokenHash,
      VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
    );

    if (!verificationToken?.isValidFor(VerificationTokenPurposeEnum.EMAIL_VERIFICATION)) {
      throw new CustomError({
        message: 'El token de verificación es inválido, expiró o ya fue utilizado.',
        code: ErrorCode.invalid_verification_email,
      });
    }

    await this.verificationTokenPort.verifyAndActivateUser(command.userId);
  }
}
