export interface PasswordResetTokenRecord {
  id: string;
  userId: number;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date | null;
}

export interface PasswordResetTokenPort {
  invalidateActiveTokensByUserId(userId: number): Promise<void>;
  save(record: Omit<PasswordResetTokenRecord, 'id'>): Promise<void>;
  findValidByTokenHash(tokenHash: string): Promise<PasswordResetTokenRecord | null>;
  markAsUsed(id: string, usedAt: Date): Promise<void>;
}
