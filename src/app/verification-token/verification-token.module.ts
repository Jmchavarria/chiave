import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VerificationTokenPort } from './domain/ports/verification-token.port';
import { TypeOrmVerificationTokenRepository } from '../auth/infrastructure/persistence/typeorm-verification-token.repository';
import { TokenHasherPort } from './domain/ports/token-hasher.port';
import { Sha256TokenHasherService } from './infrastructure/services/sha256-token-hasher.service';
import { VerificationTokenOrmEntity } from './infrastructure/persistence/orm/verification-token.orm-entity';
import { CreateVerificationTokenHandler } from './application/commands/create-verification-token/create-verification-token.handler';
import { FindVerificationTokenHandler } from './application/queries/find-verification-token/find-verification-token.handler';
import { CqrsModule } from '@nestjs/cqrs';

@Module({
  imports: [TypeOrmModule.forFeature([VerificationTokenOrmEntity]), CqrsModule],
  providers: [
    CreateVerificationTokenHandler,
    FindVerificationTokenHandler,
    {
      provide: TokenHasherPort,
      useClass: Sha256TokenHasherService,
    },
    {
      provide: VerificationTokenPort,
      useClass: TypeOrmVerificationTokenRepository,
    },
  ],
  exports: [
    VerificationTokenPort,
    TokenHasherPort,
    CreateVerificationTokenHandler,
    FindVerificationTokenHandler,
  ],
})
export class VerificationTokenModule {}
