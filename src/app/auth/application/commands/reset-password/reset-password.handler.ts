import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ResetPasswordCommand } from './reset-password.command';
import { UserRepositoryPort } from '../../../../users/domain/ports/user-repository.port';
import { PasswordHasherPort } from '../../../../users/domain/ports/password-hasher.port';
import { RefreshTokenRepositoryPort } from '../../../domain/ports/refresh-token-repository.port';
import { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';
import { TokenHasherPort } from '../../../../verification-token/domain/ports/token-hasher.port';
import { VerificationTokenPort } from '../../../../verification-token/domain/ports/verification-token.port';
import { CustomError } from '../../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../../common/errors/error-code-enum';
import { UnitOfWorkPort } from '../../../../../common/application/ports/unit-of-work.port';

@CommandHandler(ResetPasswordCommand)
export class ResetPasswordHandler implements ICommandHandler<ResetPasswordCommand, void> {
  constructor(
    private readonly verificationTokenPort: VerificationTokenPort,
    private readonly tokenHasherPort: TokenHasherPort,
    private readonly userRepository: UserRepositoryPort,
    private readonly passwordHasherPort: PasswordHasherPort,
    private readonly refreshTokenRepository: RefreshTokenRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
  ) {}

  async execute(command: ResetPasswordCommand): Promise<void> {
    const tokenHash = this.tokenHasherPort.hash(command.token);
    const tokenRecord = await this.verificationTokenPort.findByTokenHash(
      tokenHash,
      VerificationTokenPurposeEnum.PASSWORD_RESET,
    );

    if (!tokenRecord?.isValidFor(VerificationTokenPurposeEnum.PASSWORD_RESET)) {
      throw new CustomError({
        code: ErrorCodeEnum.validation_error,
        message: 'The reset link is invalid or has expired.',
        statusCode: 400,
      });
    }

    const user = await this.userRepository.findById(tokenRecord.userId);

    if (!user) {
      throw new CustomError({
        code: ErrorCodeEnum.validation_error,
        message: 'The reset link is invalid or has expired.',
        statusCode: 400,
      });
    }

    const passwordHash = await this.passwordHasherPort.hash(command.newPassword);

    await this.unitOfWork.execute(async () => {
      if (tokenRecord.id === null) {
        throw new CustomError({
          code: ErrorCodeEnum.validation_error,
          message: 'The reset link is invalid or has expired.',
          statusCode: 400,
        });
      }
      const updated = await this.userRepository.updatePassword(tokenRecord.userId, passwordHash);

      if (!updated) {
        throw new CustomError({
          code: ErrorCodeEnum.user_not_found,
          message: 'User not found',
          statusCode: 404,
        });
      }

      const tokenConsumed = await this.verificationTokenPort.markAsUsed(
        tokenRecord.id,
        VerificationTokenPurposeEnum.PASSWORD_RESET,
      );

      if (!tokenConsumed) {
        throw new CustomError({
          code: ErrorCodeEnum.validation_error,
          message: 'The reset link is invalid or has expired.',
          statusCode: 400,
        });
      }

      await this.refreshTokenRepository.revokeAllByUserId(tokenRecord.userId);
    });
  }
}
