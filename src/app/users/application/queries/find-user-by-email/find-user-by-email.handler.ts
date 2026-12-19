import { ICommandHandler, QueryHandler } from '@nestjs/cqrs';
import { FindUserByEmailQuery } from './find-user-by-email.query';
import { UserDE } from '../../../domain/entities/user.domain-entity';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';

@QueryHandler(FindUserByEmailQuery)
export class FindUserByEmailHandler implements ICommandHandler<
  FindUserByEmailQuery,
  UserDE | null
> {
  constructor(private readonly repository: UserRepositoryPort) {}

  execute(query: FindUserByEmailQuery): Promise<UserDE | null> {
    return this.repository.findByEmail(query.email);
  }
}
