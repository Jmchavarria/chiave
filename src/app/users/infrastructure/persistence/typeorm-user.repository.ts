import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserRepositoryPort } from '../../domain/ports/user-repository.port';
import { UserDE } from '../../domain/entities/user.domain-entity';
import { UserOrmEntity } from './user.orm-entity';
import { UserMapper } from '../mappers/user.mapper';
import { TypeOrmTransactionContext } from '../../../../common/infrastructure/persistence/typeorm/typeorm-transaction-context';

@Injectable()
export class TypeOrmUserRepository implements UserRepositoryPort {
  constructor(
    private readonly dataSource: DataSource,
    private readonly transactionContext: TypeOrmTransactionContext,
  ) {}

  private get repository() {
    const manager = this.transactionContext.getManager(this.dataSource.manager);

    return manager.getRepository(UserOrmEntity);
  }

  async findByEmail(email: string): Promise<UserDE | null> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.repository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: normalizedEmail })
      .getOne();

    return user ? UserMapper.toDomain(user) : null;
  }

  async save(user: UserDE): Promise<UserDE> {
    const userEntity = this.repository.create({
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });

    const savedEntity = await this.repository.save(userEntity);

    return UserMapper.toDomain(savedEntity);
  }

  async findById(id: number): Promise<UserDE | null> {
    const user = await this.repository.findOne({
      where: { id },
    });

    return user ? UserMapper.toDomain(user) : null;
  }

  async delete(userId: number): Promise<void> {
    await this.repository.delete({ id: userId });
  }

  async updatePassword(userId: number, passwordHash: string): Promise<boolean> {
    const result = await this.repository.update({ id: userId }, { passwordHash });

    return (result.affected ?? 0) > 0;
  }
}
