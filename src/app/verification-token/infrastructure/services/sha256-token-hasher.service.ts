import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { TokenHasherPort } from '../../domain/ports/token-hasher.port';

@Injectable()
export class Sha256TokenHasherService implements TokenHasherPort {
  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
