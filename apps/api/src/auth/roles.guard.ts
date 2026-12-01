import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/enums.js';
import { CUSTOMER_KEY, IS_PUBLIC_KEY, ROLES_KEY } from './decorators.js';
import type { Session } from './session.js';

/**
 * Corre después de JwtGuard, así que la sesión ya está en la petición.
 * - `@CustomerOnly()`: solo clientes del drive thru.
 * - Todo lo demás con sesión es de empleados; `@Roles()` limita además por rol.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const { session } = context.switchToHttp().getRequest<{ session?: Session }>();
    if (this.reflector.getAllAndOverride<boolean>(CUSTOMER_KEY, targets)) {
      if (session?.kind === 'CUSTOMER') return true;
      throw new ForbiddenException('Esta sección es para clientes del drive thru.');
    }

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (session?.kind === 'EMPLOYEE' && (!roles?.length || roles.includes(session.role))) return true;
    throw new ForbiddenException('Tu usuario no tiene permiso para esta sección.');
  }
}