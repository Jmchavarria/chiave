import { CustomError } from '../../../../common/errors/custom.error';
import { ErrorCode } from '../../../../common/errors/error-code-enum';
import { VerificationTokenPurposeEnum } from '../enums/verification-token-purpose.enum';

interface CreateVerificationTokenProps {
  userId: number;
  tokenHash: string;
  purpose: VerificationTokenPurposeEnum;
  ttlMinutes: number;
  createdAt?: Date;
}

interface ReconstituteVerificationTokenProps {
  id: number;
  userId: number;
  tokenHash: string;
  purpose: VerificationTokenPurposeEnum;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export class VerificationTokenDE {
  private constructor(
    public readonly id: number | null,
    public readonly userId: number,
    public readonly tokenHash: string,
    public readonly purpose: VerificationTokenPurposeEnum,
    private readonly _expiresAt: Date,
    private readonly _usedAt: Date | null,
    private readonly _createdAt: Date,
  ) {}

  get expiresAt(): Date {
    return new Date(this._expiresAt);
  }

  get usedAt(): Date | null {
    return this._usedAt ? new Date(this._usedAt) : null;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  // Factory method
  public static create(params: CreateVerificationTokenProps): VerificationTokenDE {
    const now = params.createdAt ?? new Date();

    if (!Number.isInteger(params.userId) || params.userId <= 0) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'A valid user ID is required.',
      });
    }

    if (!params.tokenHash?.trim()) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'Token hash is required.',
      });
    }

    if (!Object.values(VerificationTokenPurposeEnum).includes(params.purpose)) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'A valid token purpose is required.',
      });
    }

    if (!Number.isFinite(params.ttlMinutes) || params.ttlMinutes <= 0) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'A valid token expiration time is required.',
      });
    }

    if (Number.isNaN(now.getTime())) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'A valid creation date is required.',
      });
    }

    const expiresAt = new Date(now.getTime() + params.ttlMinutes * 60 * 1000);

    return new VerificationTokenDE(
      null,
      params.userId,
      params.tokenHash.trim(),
      params.purpose,
      expiresAt,
      null,
      now,
    );
  }

  // Reconstitution
  public static reconstitute(params: ReconstituteVerificationTokenProps): VerificationTokenDE {
    if (!Number.isInteger(params.id) || params.id <= 0) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'A valid token ID is required.',
      });
    }

    if (
      !Number.isInteger(params.userId) ||
      params.userId <= 0 ||
      !params.tokenHash?.trim() ||
      !Object.values(VerificationTokenPurposeEnum).includes(params.purpose)
    ) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'Invalid verification token data.',
      });
    }

    if (
      Number.isNaN(params.expiresAt.getTime()) ||
      Number.isNaN(params.createdAt.getTime()) ||
      (params.usedAt !== null && Number.isNaN(params.usedAt.getTime()))
    ) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'Invalid verification token dates.',
      });
    }

    return new VerificationTokenDE(
      params.id,
      params.userId,
      params.tokenHash.trim(),
      params.purpose,
      params.expiresAt,
      params.usedAt,
      params.createdAt,
    );
  }

  // Domain behavior
  public isExpired(now: Date = new Date()): boolean {
    return now >= this._expiresAt;
  }

  public isUsed(): boolean {
    return this._usedAt !== null;
  }

  public isValid(now: Date = new Date()): boolean {
    return !this.isExpired(now) && !this.isUsed();
  }

  public isValidFor(purpose: VerificationTokenPurposeEnum, now: Date = new Date()): boolean {
    return this.purpose === purpose && this.isValid(now);
  }

  public markAsUsed(now: Date = new Date()): VerificationTokenDE {
    if (this.isUsed()) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'Verification token has already been used.',
      });
    }

    if (this.isExpired(now)) {
      throw new CustomError({
        code: ErrorCode.validation_error,
        message: 'Verification token has expired.',
      });
    }

    return new VerificationTokenDE(
      this.id,
      this.userId,
      this.tokenHash,
      this.purpose,
      this._expiresAt,
      now,
      this._createdAt,
    );
  }
}
