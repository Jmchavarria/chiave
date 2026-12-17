import { VerificationTokenDE } from '../../domain/entities/verification-token.doman-entity';
import type { VerificationTokenOrmEntity } from '../persistence/orm/verification-token.orm-entity';

export class VerificationTokenMapper {
  static toPersistence(token: VerificationTokenDE): Partial<VerificationTokenOrmEntity> {
    return {
      ...(token.id !== null ? { id: token.id } : {}),
      userId: token.userId,
      tokenHash: token.tokenHash,
      purpose: token.purpose,
      expiresAt: token.expiresAt,
      usedAt: token.usedAt,
      createdAt: token.createdAt,
    };
  }

  static toDomain(entity: VerificationTokenOrmEntity): VerificationTokenDE {
    return VerificationTokenDE.reconstitute({
      id: entity.id,
      userId: entity.userId,
      tokenHash: entity.tokenHash,
      purpose: entity.purpose,
      expiresAt: new Date(entity.expiresAt),
      usedAt: entity.usedAt ? new Date(entity.usedAt) : null,
      createdAt: new Date(entity.createdAt),
    });
  }
}
