import type { VerificationTokenPurposeEnum } from '../../../domain/enums/verification-token-purpose.enum';

export class FindVerificationTokenCommand {
  constructor(
    public tokenHash: string,
    public purpose: VerificationTokenPurposeEnum,
  ) {}
}
