import type { VerificationTokenDE } from '../entities/verification-token.doman-entity';
import type { VerificationTokenPurposeEnum } from '../enums/verification-token-purpose.enum';

export interface SaveEmailTokenVerficationProps {
  userId: number;
  tokenHash: string;
  expiresAt: Date;
}
export abstract class VerificationTokenPort {
  abstract create(input: SaveEmailTokenVerficationProps): Promise<void>;

  abstract findByTokenHash(
    tokenHash: string,
    purpose: VerificationTokenPurposeEnum,
  ): Promise<VerificationTokenDE | null>;

  abstract verifyAndActivateUser(userId: number): Promise<void>;

  abstract invalidateActiveTokens(
    userId: number,
    purpose: VerificationTokenPurposeEnum,
  ): Promise<void>;

  abstract markAsUsed(id: number, purpose: VerificationTokenPurposeEnum): Promise<boolean>;
}
