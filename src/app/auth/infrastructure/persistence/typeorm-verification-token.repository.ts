import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserOrmEntity } from '../../../users/infrastructure/persistence/user.orm-entity';
import { VerificationTokenDE } from '../../../verification-token/domain/entities/verification-token.doman-entity';
import { VerificationTokenPort } from '../../../verification-token/domain/ports/verification-token.port';
import { VerificationTokenOrmEntity } from '../../../verification-token/infrastructure/persistence/orm/verification-token.orm-entity';
import { VerificationTokenPurposeEnum } from '../../../verification-token/domain/enums/verification-token-purpose.enum';
import { VerificationTokenMapper } from '../mappers/verification-token.mapper';
import { TypeOrmTransactionContext } from '../../../../common/infrastructure/persistence/typeorm/typeorm-transaction-context';

@Injectable()
export class TypeOrmVerificationTokenRepository implements VerificationTokenPort {
  constructor(
    private readonly dataSource: DataSource,
    private readonly transactionContext: TypeOrmTransactionContext,
  ) {}

  async create(input: VerificationTokenDE): Promise<void> {
    const persistenceData = VerificationTokenMapper.toPersistence(input);
    const ormEntity = this.repository.create(persistenceData);

    await this.repository.save(ormEntity);
  }

  private get repository() {
    const manager = this.transactionContext.getManager(this.dataSource.manager);

    return manager.getRepository(VerificationTokenOrmEntity);
  }
  async findByTokenHash(
    tokenHash: string,
    purpose: VerificationTokenPurposeEnum,
  ): Promise<VerificationTokenDE | null> {
    const token = await this.repository.findOne({
      where: {
        tokenHash,
        purpose,
      },
    });

    return token ? VerificationTokenMapper.toDomain(token) : null;
  }

  async verifyAndActivateUser(userId: number): Promise<void> {
    const manager = this.transactionContext.getManager(this.dataSource.manager);

    const tokenRepository = manager.getRepository(VerificationTokenOrmEntity);
    const userRepository = manager.getRepository(UserOrmEntity);

    const result = await tokenRepository
      .createQueryBuilder()
      .update(VerificationTokenOrmEntity)
      .set({
        usedAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('user_id = :userId', { userId })
      .andWhere('expires_at > CURRENT_TIMESTAMP')
      .andWhere('purpose = :purpose', {
        purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
      })
      .andWhere('used_at IS NULL')
      .execute();

    if (!result.affected) {
      throw new BadRequestException(
        'An active verification token could not be found for this user.',
      );
    }

    const userResult = await userRepository.update(
      { id: userId },
      {
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    );

    if (!userResult.affected) {
      throw new BadRequestException('The user could not be activated.');
    }
  }

  async invalidateActiveTokens(
    userId: number,
    purpose: VerificationTokenPurposeEnum,
  ): Promise<void> {
    await this.repository
      .createQueryBuilder()
      .update(VerificationTokenOrmEntity)
      .set({ usedAt: () => 'CURRENT_TIMESTAMP' })
      .where('user_id= :userId', { userId })
      .andWhere('purpose =:purpose', {
        purpose,
      })
      .andWhere('used_at IS NULL')
      .execute();
  }

  async markAsUsed(id: number, purpose: VerificationTokenPurposeEnum): Promise<boolean> {
    const result = await this.repository
      .createQueryBuilder()
      .update(VerificationTokenOrmEntity)
      .set({
        usedAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('id = :id', { id })
      .andWhere('purpose = :purpose', { purpose })
      .andWhere('expires_at > CURRENT_TIMESTAMP')
      .andWhere('used_at IS NULL')
      .execute();

    return result.affected === 1;
  }
}
