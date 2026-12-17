import type { VerificationTokenPurposeEnum } from '../../../domain/enums/verification-token-purpose.enum';

export class CreateVerificationTokenCommand {
  constructor(
    public userId: number,
    public readonly purpose: VerificationTokenPurposeEnum,
    public readonly email: string,
    public readonly name: string,
  ) {}
}
