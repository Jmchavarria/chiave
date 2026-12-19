import type { VerificationTokenPurposeEnum } from '../../../app/verification-token/domain/enums/verification-token-purpose.enum';

export abstract class EmailServicePort {
  abstract sendVerificationEmail(params: {
    to: string;
    name: string;
    token: string;
    userId: number;
    purpose: VerificationTokenPurposeEnum;
  }): Promise<void>;
}
