import { VerificationTokenDE } from '../../../verification-token/domain/entities/verification-token.doman-entity';
import type { VerificationTokenOrmEntity } from '../../../verification-token/infrastructure/persistence/orm/verification-token.orm-entity';

export class VerificationTokenMapper {
  static toDomain(entity: VerificationTokenOrmEntity): VerificationTokenDE {
    return VerificationTokenDE.reconstitute({
      id: entity.id,
      userId: entity.userId,
      tokenHash: entity.tokenHash,
      purpose: entity.purpose,
      expiresAt: entity.expiresAt,
      usedAt: entity.usedAt,
      createdAt: entity.createdAt,
    });
  }
}
