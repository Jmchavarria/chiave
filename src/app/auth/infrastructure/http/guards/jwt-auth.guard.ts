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

    // 1. Verificar si la ruta es pública
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // 2. Extracción robusta del Bearer token (soporta espacios múltiples o variaciones)
    if (!authorization?.toLowerCase().startsWith('bearer ')) {
      throw new UnauthorizedException('Token not provided');
    }

    const token = authorization.replace(/^bearer\s+/i, '').trim();

    let payload: JwtPayload;

    try {
      // 3. Verificación del token
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // 4. Validación estricta del payload (¡Corregido el error de precedencia con los paréntesis!)
    if (
      !payload ||
      !Number.isInteger(payload.sub) ||
      payload.sub <= 0 || // <--- CORREGIDO: Se quitó el "!" antes de payload.sub
      typeof payload.email !== 'string' ||
      payload.email.length === 0
    ) {
      throw new UnauthorizedException('Invalid token');
    }

    // 5. Inyectamos el usuario en la petición
    request.user = {
      sub: payload.sub,
      email: payload.email,
    };

    return true;
  }
}
