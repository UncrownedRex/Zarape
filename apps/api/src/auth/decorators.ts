import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '../generated/prisma/enums.js';
import type { Session } from './session.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const CUSTOMER_KEY = 'customerOnly';

/** La ruta no pide token (salud, login). Todo lo demás exige sesión. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Roles de empleado que pueden usar la ruta o el controlador. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** La ruta es del cliente del drive thru (RF16–RF20). Sin esto, toda ruta con sesión es de empleados. */
export const CustomerOnly = () => SetMetadata(CUSTOMER_KEY, true);

/** Sesión de quien hace la petición (la pone JwtGuard): empleado, o cliente en rutas `@CustomerOnly()`. */
export const CurrentSession = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Session => context.switchToHttp().getRequest<{ session: Session }>().session,
);