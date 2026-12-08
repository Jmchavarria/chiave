import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VaultController } from './infrastructure/http/vault.controller';
import { VaultRepositoryPort } from './domain/ports/vault-repository.port';
import { SoftDeleteVaultHandler } from './application/commands/soft-delete-vault/soft-delete-vault.handler';
import { RestoreVaultHandler } from './application/commands/restore-vault/restore-vault.handler';
import { DeleteVaultHandler } from './application/commands/delete-vault/delete-vault.handler';
import { TypeOrmVaultRepository } from './infrastructure/persistence/typeorm-vault.repository';
import { VaultItemsOrmEntity } from './infrastructure/persistence/vault-item.orm-entity';
import { FindTrashVaultsHandler } from './application/queries/find-trash-vaults/find-trash-vaults.handler';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { FindVaultByIdHandler } from './application/queries/find-vault-by-id/find-vault-by-id.handler';
import { FindVaultByUserIdHandler } from './application/queries/find-vault-by-user-id/find-vault-by-user-id.handler';
import { CreateVaultHandler } from './application/commands/create-vault/create-vault.handler';
import { EncryptionPort } from './domain/ports/encryption-repository.port';
import { EncryptionAdapter } from './infrastructure/persistence/encryption.adapter';
import { UpdateVaultHandler } from './application/commands/update-vault/update-vault.handler';
import { FindArchivedVaultsHandler } from './application/queries/find-archived-vaults/find-archived-vaults.handler';
import { ArchiveVaultHandler } from './application/commands/archive-vault/archive-vault.handler';
import { UnarchiveVaultHandler } from './application/commands/unarchive-vault/unarchive-vault.handler';

@Module({
  imports: [TypeOrmModule.forFeature([VaultItemsOrmEntity]), CqrsModule, AuthModule, UsersModule],
  controllers: [VaultController],
  providers: [
    {
      provide: VaultRepositoryPort,
      useClass: TypeOrmVaultRepository,
    },
    {
      provide: EncryptionPort,
      useClass: EncryptionAdapter,
    },
    CreateVaultHandler,
    FindVaultByUserIdHandler,
    FindVaultByIdHandler,
    SoftDeleteVaultHandler,
    RestoreVaultHandler,
    DeleteVaultHandler,
    FindTrashVaultsHandler,
    UpdateVaultHandler,
    FindArchivedVaultsHandler,
    ArchiveVaultHandler,
    UnarchiveVaultHandler,
  ],
  exports: [VaultRepositoryPort, TypeOrmModule],
})
export class VaultModule {}
