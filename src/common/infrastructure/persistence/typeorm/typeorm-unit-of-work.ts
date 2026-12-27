import type { DataSource } from 'typeorm';
import type { UnitOfWorkPort } from '../../../application/ports/unit-of-work.port';
import type { TypeOrmTransactionContext } from './typeorm-transaction-context';

export class TypeOrmUnitOfWork implements UnitOfWorkPort {
  constructor(
    private readonly dataSource: DataSource,
    private readonly transactionContext: TypeOrmTransactionContext,
  ) {}

  async execute<T>(work: () => Promise<T>): Promise<T> {
    return this.dataSource.transaction(async (manager) => {
      return this.transactionContext.run(manager, work);
    });
  }
}
