import { Injectable } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';

import {
  RefreshTokenRepositoryPort,
  RefreshTokenSession,
} from '../../domain/ports/refresh-token-repository.port';
import { RefreshTokenOrmEntity } from './orm/refresh-token.orm-entity';
import { TypeOrmTransactionContext } from '../../../../common/infrastructure/persistence/typeorm/typeorm-transaction-context';

@Injectable()
export class TypeOrmRefreshTokenRepository implements RefreshTokenRepositoryPort {
  constructor(
    private readonly transactionContext: TypeOrmTransactionContext,
    private readonly dataSource: DataSource,
  ) {}

  private get repository() {
    const manager = this.transactionContext.getManager(this.dataSource.manager);

    return manager.getRepository(RefreshTokenOrmEntity);
  }

  async create(session: RefreshTokenSession): Promise<void> {
    await this.repository.save(this.repository.create(session));
  }

  async findByJti(jti: string): Promise<RefreshTokenSession | null> {
    const session = await this.repository.findOne({
      where: { jti },
    });

    if (!session) {
      return null;
    }

    return {
      userId: session.userId,
      jti: session.jti,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
      revokedAt: session.revokedAt,
    };
  }

  async rotate(currentJti: string, nextSession: RefreshTokenSession): Promise<boolean> {
    const result = await this.repository.update(
      { jti: currentJti, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    if (result.affected !== 1) {
      return false;
    }

    await this.create(nextSession);

    return true;
  }

  async revoke(jti: string): Promise<boolean> {
    const result = await this.repository.update(
      { jti, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    return (result.affected ?? 0) > 0;
  }

  async revokeAllByUserId(userId: number): Promise<void> {
    await this.repository.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}
