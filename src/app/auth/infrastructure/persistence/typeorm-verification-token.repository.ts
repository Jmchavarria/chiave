import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UserOrmEntity } from '../../../users/infrastructure/persistence/user.orm-entity';
import { VerificationTokenMapper } from '../mappers/verification-token.mapper';
import { VerificationTokenDE } from '../../../verification-token/domain/entities/verification-token.doman-entity';
import {
  VerificationTokenPort,
  SaveEmailTokenVerficationProps,
} from '../../../verification-token/domain/ports/verification-token.port';
import { VerificationTokenOrmEntity } from '../../../verification-token/infrastructure/persistence/orm/verification-token.orm-entity';
import { VerificationTokenPurposeEnum } from '../../../verification-token/domain/enums/verification-token-purpose.enum';

@Injectable()
export class TypeOrmVerificationTokenRepository implements VerificationTokenPort {
  constructor(
    @InjectRepository(VerificationTokenOrmEntity)
    private readonly repository: Repository<VerificationTokenOrmEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(input: SaveEmailTokenVerficationProps): Promise<void> {
    await this.repository.save(input);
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
    await this.dataSource.transaction(async (manager) => {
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
    });
  }
}
