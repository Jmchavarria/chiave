import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserOrmEntity } from '../../../../users/infrastructure/persistence/user.orm-entity';
import { VerificationTokenPurposeEnum } from '../../../domain/enums/verification-token-purpose.enum';

@Entity({ name: 'verification_tokens' })
@Index('UQ_verification_tokens_token_hash', ['tokenHash'], {
  unique: true,
})
@Index('IDX_verification_tokens_user_id', ['userId'])
export class VerificationTokenOrmEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: UserOrmEntity;

  @Column({ name: 'token_hash', type: 'varchar', length: 255 })
  tokenHash: string;

  @Column({
    name: 'purpose',
    type: 'enum',
    enum: VerificationTokenPurposeEnum,
  })
  purpose: VerificationTokenPurposeEnum;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
