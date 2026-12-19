import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../../common/errors/error-code-enum';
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
        code: ErrorCodeEnum.invalid_verification_email,
      });
    }

    const tokenHash = this.tokenHasherPort.hash(command.token);

    const verificationToken = await this.verificationTokenPort.findByTokenHash(
      tokenHash,
      command.purpose,
    );

    if (!verificationToken) {
      throw new CustomError({
        code: ErrorCodeEnum.invalid_verification_email,
        message: 'No existe verification token',
        statusCode: 404,
      });
    }

    console.log(typeof command.userId);
    console.log('DE LA CONSULTA', typeof verificationToken.userId);

    if (verificationToken.userId !== command.userId) {
      throw new CustomError({
        message: 'El token de verificación no corresponde al usuario.',
        code: ErrorCodeEnum.invalid_verification_email,
      });
    }

    if (!verificationToken.isValidFor(command.purpose)) {
      throw new CustomError({
        message: 'El token de verificación es inválido, expiró o ya fue utilizado.',
        code: ErrorCodeEnum.invalid_verification_email,
      });
    }

    if (command.purpose === VerificationTokenPurposeEnum.EMAIL_VERIFICATION) {
      await this.verificationTokenPort.verifyAndActivateUser(command.userId);
    }
  }
}
