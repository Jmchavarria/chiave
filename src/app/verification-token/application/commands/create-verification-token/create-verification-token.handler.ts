import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateVerificationTokenCommand } from './create-verification-token.command';
import { VerificationTokenPort } from '../../../domain/ports/verification-token.port';
import { randomBytes } from 'node:crypto';
import { EmailServicePort } from '../../../../../common/email/ports/email-service.port';
import { ConfigService } from '@nestjs/config';
import { TokenHasherPort } from '../../../domain/ports/token-hasher.port';
import { VerificationTokenDE } from '../../../domain/entities/verification-token.doman-entity';
import { CommandBus } from '@nestjs/cqrs';
import { InvalidateActiveTokensCommand } from '../invalidate-active-tokens/invalidate-active-tokens.handler';
@CommandHandler(CreateVerificationTokenCommand)
export class CreateVerificationTokenHandler implements ICommandHandler<
  CreateVerificationTokenCommand,
  void
> {
  constructor(
    private readonly verificationTokenPort: VerificationTokenPort,
    private readonly emailService: EmailServicePort,
    private readonly tokenHasherPort: TokenHasherPort,
    private readonly configService: ConfigService,
    private readonly commandBus: CommandBus,
  ) {}
  async execute(command: CreateVerificationTokenCommand): Promise<void> {
    const token = randomBytes(32).toString('hex');

    const tokenHash = this.tokenHasherPort.hash(token);

    const ttlMinutes = Number(
      this.configService.getOrThrow<number>('VERIFICATION_TOKEN_TTL_MINUTES'),
    );

    await this.verificationTokenPort.create(
      VerificationTokenDE.create({
        userId: command.userId,
        tokenHash,
        purpose: command.purpose,
        ttlMinutes,
      }),
    );

    await this.commandBus.execute(
      new InvalidateActiveTokensCommand(command.userId, command.purpose),
    );

    await this.emailService.sendVerificationEmail({
      name: command.name,
      to: command.email,
      token,
      userId: command.userId,
      purpose: command.purpose,
    });
  }
}
