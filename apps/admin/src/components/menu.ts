import {
  ChartBarIcon,
  CoffeeIcon,
  CreditCardIcon,
  ForkKnifeIcon,
  type Icon,
  MegaphoneIcon,
  PackageIcon,
  ReceiptIcon,
  StorefrontIcon,
  TagIcon,
  UsersIcon,
} from '@phosphor-icons/react';

export interface MenuItem {
  path: string;
  label: string;
  description: string;
  icon: Icon;
}

/** RDF0101: menú de gestión con Sucursal, Usuario, Alimento, Bebida y Combo. */
export const CATALOG_MENU: MenuItem[] = [
  { path: '/branches', label: 'Sucursales', description: 'Dirección, GPS, foto, página y horarios.', icon: StorefrontIcon },
  { path: '/employees', label: 'Usuarios', description: 'Empleados y sus contraseñas.', icon: UsersIcon },
  { path: '/foods', label: 'Alimentos', description: 'Platillos, ensaladas, tortas, postres y fruta.', icon: ForkKnifeIcon },
  { path: '/drinks', label: 'Bebidas', description: 'Cafés, jugos, aguas y refrescos.', icon: CoffeeIcon },
  { path: '/combos', label: 'Combos', description: 'Paquetes con ahorro para el cliente.', icon: PackageIcon },
];

/** Catálogos de apoyo que usan los de arriba. */
export const SUPPORT_MENU: MenuItem[] = [
  { path: '/categories', label: 'Categorías', description: 'Cómo se agrupa el menú.', icon: TagIcon },
];

/** Venta y distribución: dashboard, consultas de comandas y pagos (RDF1002, RDF130102) y gasto de mercadeo. */
export const SALES_MENU: MenuItem[] = [
  { path: '/dashboard', label: 'Dashboard', description: 'Ventas, canales, productos y tiempos.', icon: ChartBarIcon },
  { path: '/orders', label: 'Comandas', description: 'Por rango de días o de total, con su detalle.', icon: ReceiptIcon },
  { path: '/payments', label: 'Pagos', description: 'Por rango de fechas o de cantidad.', icon: CreditCardIcon },
  { path: '/marketing', label: 'Mercadeo', description: 'Lo que se invierte en cada campaña.', icon: MegaphoneIcon },
];