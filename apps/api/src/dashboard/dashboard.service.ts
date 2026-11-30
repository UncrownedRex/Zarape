import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { toNumber } from '../common/decimals.js';
import { dayRange, localDayString } from '../common/local-day.js';
import { containsText } from '../common/query.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { OrderStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateMarketingExpenseDto,
  DashboardDto,
  DashboardQueryDto,
  MarketingExpenseDto,
  UpdateMarketingExpenseDto,
} from './dto.js';

/** Una comanda cuenta como venta desde que se paga. */
const SOLD: OrderStatus[] = ['PAID', 'IN_KITCHEN', 'READY', 'DELIVERED'];
const DAY_MS = 24 * 60 * 60 * 1000;
/** León no tiene horario de verano: siempre UTC−6. */
const LOCAL_OFFSET_MS = -6 * 60 * 60 * 1000;

const round2 = (value: number) => Math.round(value * 100) / 100;
const minutes = (from: Date, to: Date) => (to.getTime() - from.getTime()) / 60_000;
const average = (values: number[]) =>
  values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10 : null;
const dateOnly = (day: string) => new Date(`${day}T00:00:00.000Z`);
const dayOf = (date: Date) => date.toISOString().slice(0, 10);

const WITH_BRANCH = { branch: { select: { name: true } } } as const;
type ExpenseRow = Prisma.MarketingExpenseGetPayload<{ include: typeof WITH_BRANCH }>;

function toExpenseDto(expense: ExpenseRow): MarketingExpenseDto {
  return {
    id: expense.id,
    campaign: expense.campaign,
    channel: expense.channel,
    amount: toNumber(expense.amount),
    startDate: dayOf(expense.startDate),
    endDate: dayOf(expense.endDate),
    branchId: expense.branchId,
    branchName: expense.branch?.name ?? null,
  };
}

/**
 * Dashboard de administración (lineamientos del profesor). De dónde sale cada indicador:
 * docs/modelo-de-datos.md.
 */
@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(query: DashboardQueryDto): Promise<DashboardDto> {
    const to = query.to ?? localDayString();
    const from = query.from ?? dayOf(new Date(dateOnly(to).getTime() - 29 * DAY_MS));
    if (from > to) throw new BadRequestException(['El periodo empieza después de que termina.']);

    const period = dayRange(from, to);
    const branchId = query.branchId;
    const sold: Prisma.OrderWhereInput = { status: { in: SOLD }, paidAt: period, branchId };
    const last30 = new Date(Date.now() - 30 * DAY_MS);

    const [orders, byStatus, top, branches, registered, newInPeriod, repeat, expenses, satisfaction] = await Promise.all([
      this.prisma.order.findMany({
        where: sold,
        select: { total: true, channel: true, branchId: true, paidAt: true, readyAt: true, deliveredAt: true },
      }),
      this.prisma.order.groupBy({ by: ['status'], where: { createdAt: period, branchId }, _count: true }),
      this.prisma.orderItem.groupBy({
        by: ['type', 'name'],
        where: { order: sold },
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10,
      }),
      this.prisma.branch.findMany({ select: { id: true, name: true } }),
      this.prisma.customer.count({ where: { status: 'ACTIVE' } }),
      this.prisma.customer.count({ where: { createdAt: period } }),
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: { status: { in: SOLD }, paidAt: { gte: last30 }, customerId: { not: null }, branchId },
        _count: true,
      }),
      this.prisma.marketingExpense.aggregate({
        where: {
          startDate: { lte: dateOnly(to) },
          endDate: { gte: dateOnly(from) },
          ...(branchId === undefined ? {} : { OR: [{ branchId }, { branchId: null }] }),
        },
        _sum: { amount: true },
      }),
      this.prisma.rating.aggregate({ where: { order: sold }, _avg: { stars: true }, _count: true }),
    ]);

    const total = round2(orders.reduce((sum, order) => sum + toNumber(order.total), 0));
    const group = <K extends string | number>(key: (order: (typeof orders)[number]) => K) => {
      const groups = new Map<K, { total: number; orders: number }>();
      for (const order of orders) {
        const current = groups.get(key(order)) ?? { total: 0, orders: 0 };
        groups.set(key(order), { total: round2(current.total + toNumber(order.total)), orders: current.orders + 1 });
      }
      return [...groups].map(([value, sums]) => ({ value, ...sums }));
    };
    const local = (date: Date) => new Date(date.getTime() + LOCAL_OFFSET_MS);
    const branchName = new Map(branches.map((branch) => [branch.id, branch.name]));
    const spend = toNumber(expenses._sum.amount ?? 0);

    return {
      from,
      to,
      sales: { total, orders: orders.length, averageTicket: orders.length ? round2(total / orders.length) : 0 },
      byBranch: group((order) => order.branchId)
        .map(({ value, ...sums }) => ({ branchId: value, name: branchName.get(value) ?? '', ...sums }))
        .sort((a, b) => b.total - a.total),
      byChannel: group((order) => order.channel).map(({ value, ...sums }) => ({ channel: value, ...sums })),
      byDay: group((order) => dayOf(local(order.paidAt!)))
        .map(({ value, ...sums }) => ({ day: value, ...sums }))
        .sort((a, b) => a.day.localeCompare(b.day)),
      byHour: group((order) => local(order.paidAt!).getUTCHours())
        .map(({ value, orders: count }) => ({ hour: value, orders: count }))
        .sort((a, b) => a.hour - b.hour),
      topProducts: top.map((item) => ({
        type: item.type,
        name: item.name,
        quantity: item._sum.quantity ?? 0,
        total: toNumber(item._sum.lineTotal ?? 0),
      })),
      byStatus: byStatus.map((row) => ({ status: row.status, count: row._count })),
      operation: {
        prepMinutes: average(orders.filter((order) => order.readyAt).map((order) => minutes(order.paidAt!, order.readyAt!))),
        pickupMinutes: average(
          orders.filter((order) => order.readyAt && order.deliveredAt).map((order) => minutes(order.readyAt!, order.deliveredAt!)),
        ),
      },
      customers: { registered, newInPeriod, repeat30d: repeat.filter((row) => row._count >= 2).length },
      marketing: {
        spend,
        costPerNewCustomer: spend > 0 && newInPeriod > 0 ? round2(spend / newInPeriod) : null,
        roi: spend > 0 ? round2((total - spend) / spend) : null,
      },
      satisfaction: {
        average: satisfaction._avg.stars === null ? null : Math.round(satisfaction._avg.stars * 10) / 10,
        count: satisfaction._count,
      },
    };
  }

  async expenses(text?: string): Promise<MarketingExpenseDto[]> {
    const expenses = await this.prisma.marketingExpense.findMany({
      where: text ? { OR: [{ campaign: containsText(text) }, { channel: containsText(text) }] } : undefined,
      include: WITH_BRANCH,
      orderBy: { startDate: 'desc' },
    });
    return expenses.map(toExpenseDto);
  }

  async createExpense(dto: CreateMarketingExpenseDto): Promise<MarketingExpenseDto> {
    this.ensureDates(dto.startDate, dto.endDate);
    const expense = await this.prisma.marketingExpense.create({
      data: { ...dto, startDate: dateOnly(dto.startDate), endDate: dateOnly(dto.endDate) },
      include: WITH_BRANCH,
    });
    return toExpenseDto(expense);
  }

  async updateExpense(id: number, dto: UpdateMarketingExpenseDto): Promise<MarketingExpenseDto> {
    const current = await this.prisma.marketingExpense.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('No encontramos ese gasto.');
    this.ensureDates(dto.startDate ?? dayOf(current.startDate), dto.endDate ?? dayOf(current.endDate));
    const expense = await this.prisma.marketingExpense.update({
      where: { id },
      data: {
        ...dto,
        startDate: dto.startDate ? dateOnly(dto.startDate) : undefined,
        endDate: dto.endDate ? dateOnly(dto.endDate) : undefined,
      },
      include: WITH_BRANCH,
    });
    return toExpenseDto(expense);
  }

  /** Nada depende de un gasto: siempre se borra. */
  async removeExpense(id: number): Promise<{ action: 'DELETED'; message: string }> {
    const expense = await this.prisma.marketingExpense.delete({ where: { id } });
    return { action: 'DELETED', message: `El gasto de ${expense.campaign} se eliminó.` };
  }

  private ensureDates(start: string, end: string): void {
    if (start > end) throw new BadRequestException(['La campaña termina antes de empezar.']);
  }
}
