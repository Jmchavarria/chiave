import { UserDE } from '../../domain/entities/user.domain-entity';
import { UserOrmEntity } from '../persistence/user.orm-entity';

export class UserMapper {
  static toDomain(user: UserOrmEntity): UserDE {
    return UserDE.reconstitute({
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }

  static toPersistence(user: UserDE): UserOrmEntity {
    const entity = new UserOrmEntity();

    if (user.id !== undefined) {
      entity.id = user.id;
    }

    entity.name = user.name;
    entity.email = user.email;
    entity.passwordHash = user.passwordHash;
    entity.status = user.status;
    entity.emailVerifiedAt = user.emailVerifiedAt;

    return entity;
  }
}
