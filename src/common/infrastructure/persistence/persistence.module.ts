import { Global, Module } from '@nestjs/common';
import { TypeOrmUnitOfWork } from './typeorm/typeorm-unit-of-work';
import { UnitOfWorkPort } from '../../application/ports/unit-of-work.port';
import { TypeOrmTransactionContext } from './typeorm/typeorm-transaction-context';

@Global()
@Module({
  providers: [
    TypeOrmTransactionContext,
    TypeOrmUnitOfWork,
    {
      provide: UnitOfWorkPort,
      useExisting: TypeOrmUnitOfWork,
    },
  ],
  exports: [UnitOfWorkPort, TypeOrmTransactionContext],
})
export class PersistenceModule {}
