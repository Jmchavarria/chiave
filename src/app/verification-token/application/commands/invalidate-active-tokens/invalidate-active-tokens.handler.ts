import type { VerificationTokenPurposeEnum } from '../../../domain/enums/verification-token-purpose.enum';

export class InvalidateActiveTokensCommand {
  constructor(
    public readonly userId: number,
    public readonly purpose: VerificationTokenPurposeEnum,
  ) {}
}
