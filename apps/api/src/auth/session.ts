import type { Role } from '../generated/prisma/enums.js';

/** Datos que viajan en el JWT del empleado (RF01). */
export interface EmployeeSession {
  sub: number;
  username: string;
  role: Role;
  kind: 'EMPLOYEE';
}

/** Datos que viajan en el JWT del cliente del drive thru (RF16). */
export interface CustomerSession {
  sub: number;
  username: string;
  kind: 'CUSTOMER';
}

export type Session = EmployeeSession | CustomerSession;