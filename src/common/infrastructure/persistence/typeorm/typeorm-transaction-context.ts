import { AsyncLocalStorage } from 'async_hooks';
import type { EntityManager } from 'typeorm';

export class TypeOrmTransactionContext {
  private readonly storage = new AsyncLocalStorage<EntityManager>();

  run<T>(manager: EntityManager, callback: () => Promise<T>): Promise<T> {
    return this.storage.run(manager, callback);
  }

  getManager(fallback: EntityManager): EntityManager {
    return this.storage.getStore() ?? fallback;
  }
}
