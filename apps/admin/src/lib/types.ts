import type { CategoryType, Channel, OrderStatus, PaymentStatus, ProductType, Role, Status } from '@zarape/shared';

/** Respuestas de la API (ver Swagger en /api/docs). */

export interface SessionEmployee {
  id: number;
  username: string;
  role: Role;
}

export interface DeletionResult {
  action: 'DELETED' | 'DEACTIVATED';
  message: string;
}

export interface Branch {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  photoUrl: string;
  url: string;
  hours: string;
  status: Status;
}

export interface Employee {
  id: number;
  username: string;
  role: Role;
  branchId: number | null;
  branch: { id: number; name: string } | null;
  status: Status;
}

export interface EmployeeWithPassword extends Employee {
  password: string;
}

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  status: Status;
  productCount: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  photoUrl: string;
  price: number;
  categoryId: number;
  category: { id: number; name: string };
  status: Status;
}

export interface ComboItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  status: Status;
}

export interface Combo {
  id: number;
  name: string;
  description: string;
  photoUrl: string;
  price: number;
  status: Status;
  foods: ComboItem[];
  drinks: ComboItem[];
  separatePrice: number;
  savings: number;
}

export interface OrderItem {
  id: number;
  type: ProductType;
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/** RF10: comanda con su detalle (RF11). */
export interface Order {
  id: number;
  qrToken: string;
  ticketNumber: number | null;
  channel: Channel;
  status: OrderStatus;
  branchId: number;
  branch: { id: number; name: string; address: string };
  customerName: string | null;
  rating: { stars: number; comment: string | null } | null;
  subtotal: number;
  tax: number;
  total: number;
  createdAt: string;
  paidAt: string | null;
  readyAt: string | null;
  deliveredAt: string | null;
  items: OrderItem[];
}

/** RF13: pago. Sin número completo ni CVV. */
export interface Payment {
  id: number;
  orderId: number;
  holderName: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  amount: number;
  status: PaymentStatus;
  reference: string;
  paidAt: string;
}

export interface MarketingExpense {
  id: number;
  campaign: string;
  channel: string;
  amount: number;
  startDate: string;
  endDate: string;
  branchId: number | null;
  branchName: string | null;
}

export interface Dashboard {
  from: string;
  to: string;
  sales: { total: number; orders: number; averageTicket: number };
  byBranch: { branchId: number; name: string; total: number; orders: number }[];
  byChannel: { channel: Channel; total: number; orders: number }[];
  byDay: { day: string; total: number; orders: number }[];
  byHour: { hour: number; orders: number }[];
  topProducts: { type: ProductType; name: string; quantity: number; total: number }[];
  byStatus: { status: OrderStatus; count: number }[];
  operation: { prepMinutes: number | null; pickupMinutes: number | null };
  customers: { registered: number; newInPeriod: number; repeat30d: number };
  marketing: { spend: number; costPerNewCustomer: number | null; roi: number | null };
  satisfaction: { average: number | null; count: number };
}