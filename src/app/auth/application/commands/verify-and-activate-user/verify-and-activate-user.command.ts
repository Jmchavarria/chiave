import type { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';

export class verifyAndActivateUserCommand {
  constructor(
    public userId: number,
    public token: string,
    public purpose: VerificationTokenPurposeEnum,
  ) {}
}
