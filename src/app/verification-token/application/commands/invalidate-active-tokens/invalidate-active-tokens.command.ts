import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InvalidateActiveTokensCommand } from './invalidate-active-tokens.handler';
import { VerificationTokenPort } from '../../../domain/ports/verification-token.port';

@CommandHandler(InvalidateActiveTokensCommand)
export class InvalidateActiveTokensHandler implements ICommandHandler<
  InvalidateActiveTokensCommand,
  void
> {
  constructor(private readonly verificationTokenPort: VerificationTokenPort) {}

  execute(command: InvalidateActiveTokensCommand): Promise<void> {
    return this.verificationTokenPort.invalidateActiveTokens(command.userId, command.purpose);
  }
}
