/**
 * Ventas de muestra para enseñar el dashboard: tres semanas de comandas entregadas (kiosko y
 * drive thru), con su pago y algunas calificaciones. Necesita el seed corrido antes.
 *
 * Solo corre una vez: si ya hay pagos con referencia "DEMO-", no hace nada.
 * Uso: pnpm --filter @zarape/api db:demo
 */
import 'dotenv/config';
import { calculateOrder } from '@zarape/shared';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { pgAdapter } from '../src/prisma/pg-adapter.js';

const prisma = new PrismaClient({ adapter: pgAdapter(process.env['DATABASE_URL']) });

const DAYS = 21;
/** León: UTC−6 todo el año. */
const OFFSET_HOURS = 6;
/** Peso de cada hora de servicio (7:00 a 14:00): el pico es a media mañana. */
const HOURS = [7, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 12, 13, 14];

// Generador con semilla fija: las ventas de muestra salen iguales cada vez
let seed = 20261116;
function random(): number {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;

async function main(): Promise<void> {
  if (await prisma.payment.findFirst({ where: { reference: { startsWith: 'DEMO-' } } })) {
    console.log('Las ventas de muestra ya existen.');
    return;
  }
  const [branches, foods, drinks, combos, customer] = await Promise.all([
    prisma.branch.findMany({ where: { status: 'ACTIVE' } }),
    prisma.food.findMany({ where: { status: 'ACTIVE' } }),
    prisma.drink.findMany({ where: { status: 'ACTIVE' } }),
    prisma.combo.findMany({ where: { status: 'ACTIVE' } }),
    prisma.customer.findFirst({ where: { status: 'ACTIVE' }, include: { paymentMethod: true } }),
  ]);
  if (!branches.length || !foods.length || !drinks.length) throw new Error('Corre primero el seed (db:seed).');

  const menu = [
    ...foods.map((p) => ({ type: 'FOOD' as const, id: p.id, name: p.name, price: Number(p.price) })),
    ...drinks.map((p) => ({ type: 'DRINK' as const, id: p.id, name: p.name, price: Number(p.price) })),
    // Los combos pesan doble: son el producto que se promueve
    ...[...combos, ...combos].map((p) => ({ type: 'COMBO' as const, id: p.id, name: p.name, price: Number(p.price) })),
  ];

  let created = 0;
  const today = new Date(new Date(Date.now() - OFFSET_HOURS * 3_600_000).toISOString().slice(0, 10));
  for (let daysAgo = DAYS; daysAgo >= 1; daysAgo--) {
    const day = new Date(today.getTime() - daysAgo * 86_400_000);
    const weekend = [0, 6].includes(day.getUTCDay());
    for (const branch of branches) {
      const orders = Math.round((weekend ? 9 : 6) + random() * 5);
      for (let ticketNumber = 1; ticketNumber <= orders; ticketNumber++) {
        const driveThru = customer !== null && random() < 0.35;
        const paidAt = new Date(day.getTime() + (pick(HOURS) + OFFSET_HOURS) * 3_600_000 + Math.floor(random() * 3_600_000));
        const readyAt = new Date(paidAt.getTime() + (6 + random() * 9) * 60_000);
        const deliveredAt = new Date(readyAt.getTime() + (1 + random() * 5) * 60_000);

        const chosen = new Map<string, { product: (typeof menu)[number]; quantity: number }>();
        for (let i = 0, lines = 1 + Math.floor(random() * 3); i < lines; i++) {
          const product = pick(menu);
          const key = `${product.type}:${product.id}`;
          chosen.set(key, { product, quantity: (chosen.get(key)?.quantity ?? 0) + 1 + Math.floor(random() * 2) });
        }
        const { lines, subtotal, tax, total } = calculateOrder(
          [...chosen.values()].map(({ product, quantity }) => ({ product, quantity, unitPrice: product.price })),
        );
        const method = driveThru ? customer.paymentMethod : null;

        await prisma.order.create({
          data: {
            channel: driveThru ? 'DRIVE_THRU' : 'KIOSK',
            customerId: driveThru ? customer.id : null,
            status: 'DELIVERED',
            branchId: branch.id,
            ticketNumber,
            ticketDate: day,
            subtotal,
            tax,
            total,
            createdAt: paidAt,
            paidAt,
            readyAt,
            deliveredAt,
            items: {
              create: lines.map((line) => ({
                type: line.product.type,
                foodId: line.product.type === 'FOOD' ? line.product.id : null,
                drinkId: line.product.type === 'DRINK' ? line.product.id : null,
                comboId: line.product.type === 'COMBO' ? line.product.id : null,
                name: line.product.name,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                lineTotal: line.lineTotal,
              })),
            },
            payments: {
              create: {
                holderName: method?.holderName ?? 'Comensal de muestra',
                brand: method?.brand ?? 'VISA',
                last4: method?.last4 ?? '4242',
                expMonth: method?.expMonth ?? 12,
                expYear: method?.expYear ?? 2030,
                amount: total,
                status: 'APPROVED',
                reference: `DEMO-${String(created).padStart(5, '0')}`,
                paidAt,
              },
            },
            rating: driveThru && random() < 0.7 ? { create: { stars: pick([5, 5, 5, 4, 4, 3]), createdAt: deliveredAt } } : undefined,
          },
        });
        created++;
      }
    }
  }
  console.log(`Ventas de muestra listas: ${created} comandas en ${DAYS} días.`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}