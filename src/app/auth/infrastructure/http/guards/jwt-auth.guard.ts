import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../../../decorators/public.decorator';

interface JwtPayload {
  sub: number;
  email: string;
}

interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  user?: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), // Revisa el método específico (ej: create o deleteAccount)
      context.getClass(), // Revisa si está a nivel de toda la clase (el controlador)
    ]);

    // 2. Si es público, dejamos pasar la petición sin validar token
    if (isPublic) {
      return true;
    }
    if (!authorization?.startsWith('Bearer')) {
      throw new UnauthorizedException('Token not provided');
    }

    const token = authorization.slice(7);

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (
      !payload ||
      !Number.isInteger(payload.sub) ||
      payload.sub <= 0 ||
      typeof payload.email !== 'string' ||
      payload.email.length === 0
    ) {
      throw new UnauthorizedException('Invalid token');
    }

    request.user = {
      sub: payload.sub,
      email: payload.email,
    };

    return true;
  }
}
