import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';
import { Trim } from '../common/query.js';
import { Channel, OrderStatus, ProductType } from '../generated/prisma/enums.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MESSAGE = 'La fecha va como AAAA-MM-DD.';

/** Periodo del dashboard (días locales, ambos incluidos) y sucursal opcional. */
export class DashboardQueryDto {
  @ApiPropertyOptional({ example: '2026-11-01', description: 'Desde este día. Sin valor: 30 días antes de `to`.' })
  @IsOptional()
  @Trim()
  @Matches(DAY, { message: DAY_MESSAGE })
  from?: string;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'Hasta este día. Sin valor: hoy.' })
  @IsOptional()
  @Trim()
  @Matches(DAY, { message: DAY_MESSAGE })
  to?: string;

  @ApiPropertyOptional({ description: 'Sin valor: todas las sucursales.' })
  @IsOptional()
  @Trim()
  @Type(() => Number)
  @IsInt()
  branchId?: number;
}

export class SalesDto {
  @ApiProperty({ description: 'Suma de comandas pagadas, MXN con IVA.' }) total: number;
  @ApiProperty() orders: number;
  @ApiProperty() averageTicket: number;
}

export class BranchSalesDto {
  @ApiProperty() branchId: number;
  @ApiProperty() name: string;
  @ApiProperty() total: number;
  @ApiProperty() orders: number;
}

export class ChannelSalesDto {
  @ApiProperty({ enum: Channel }) channel: Channel;
  @ApiProperty() total: number;
  @ApiProperty() orders: number;
}

export class DaySalesDto {
  @ApiProperty({ example: '2026-11-16' }) day: string;
  @ApiProperty() total: number;
  @ApiProperty() orders: number;
}

export class HourDemandDto {
  @ApiProperty({ example: 9, description: 'Hora local (0–23).' }) hour: number;
  @ApiProperty() orders: number;
}

export class TopProductDto {
  @ApiProperty({ enum: ProductType }) type: ProductType;
  @ApiProperty() name: string;
  @ApiProperty() quantity: number;
  @ApiProperty() total: number;
}

export class StatusCountDto {
  @ApiProperty({ enum: OrderStatus }) status: OrderStatus;
  @ApiProperty() count: number;
}

export class OperationDto {
  @ApiProperty({ nullable: true, description: 'Minutos promedio de pagada a lista.' }) prepMinutes: number | null;
  @ApiProperty({ nullable: true, description: 'Minutos promedio de lista a entregada.' }) pickupMinutes: number | null;
}

export class CustomersSummaryDto {
  @ApiProperty({ description: 'Clientes activos del drive thru.' }) registered: number;
  @ApiProperty({ description: 'Registrados en el periodo.' }) newInPeriod: number;
  @ApiProperty({ description: 'Clientes con 2 o más pedidos en los últimos 30 días.' }) repeat30d: number;
}

export class MarketingSummaryDto {
  @ApiProperty({ description: 'Gasto de las campañas que tocan el periodo.' }) spend: number;
  @ApiProperty({ nullable: true, description: 'Gasto entre clientes nuevos.' }) costPerNewCustomer: number | null;
  @ApiProperty({ nullable: true, description: '(ventas − gasto) / gasto.' }) roi: number | null;
}

export class SatisfactionDto {
  @ApiProperty({ nullable: true, description: 'Promedio de estrellas (1 a 5).' }) average: number | null;
  @ApiProperty() count: number;
}

export class DashboardDto {
  @ApiProperty() from: string;
  @ApiProperty() to: string;
  @ApiProperty({ type: SalesDto }) sales: SalesDto;
  @ApiProperty({ type: [BranchSalesDto] }) byBranch: BranchSalesDto[];
  @ApiProperty({ type: [ChannelSalesDto] }) byChannel: ChannelSalesDto[];
  @ApiProperty({ type: [DaySalesDto] }) byDay: DaySalesDto[];
  @ApiProperty({ type: [HourDemandDto] }) byHour: HourDemandDto[];
  @ApiProperty({ type: [TopProductDto] }) topProducts: TopProductDto[];
  @ApiProperty({ type: [StatusCountDto] }) byStatus: StatusCountDto[];
  @ApiProperty({ type: OperationDto }) operation: OperationDto;
  @ApiProperty({ type: CustomersSummaryDto }) customers: CustomersSummaryDto;
  @ApiProperty({ type: MarketingSummaryDto }) marketing: MarketingSummaryDto;
  @ApiProperty({ type: SatisfactionDto }) satisfaction: SatisfactionDto;
}

/** Inversión en mercadeo: alimenta el costo de adquisición y el ROI del dashboard. */
export class CreateMarketingExpenseDto {
  @ApiProperty({ example: 'Combo de la semana' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe el nombre de la campaña.' })
  @MaxLength(80)
  campaign: string;

  @ApiProperty({ example: 'Redes sociales' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe el medio.' })
  @MaxLength(60)
  channel: string;

  @ApiProperty({ example: 1500 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El monto lleva máximo dos decimales.' })
  @Min(0.01, { message: 'El monto debe ser mayor a cero.' })
  amount: number;

  @ApiProperty({ example: '2026-11-01' })
  @Trim()
  @Matches(DAY, { message: DAY_MESSAGE })
  startDate: string;

  @ApiProperty({ example: '2026-11-30' })
  @Trim()
  @Matches(DAY, { message: DAY_MESSAGE })
  endDate: string;

  @ApiPropertyOptional({ nullable: true, description: 'Sucursal de la campaña; vacío = todas.' })
  @IsOptional()
  @ValidateIf((_object, value) => value !== null)
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  branchId?: number | null;
}

export class UpdateMarketingExpenseDto extends PartialType(CreateMarketingExpenseDto) {}

export class MarketingExpenseQueryDto {
  @ApiPropertyOptional({ description: 'Parte del nombre de la campaña o del medio.' })
  @IsOptional()
  @Trim()
  @IsString()
  text?: string;
}

export class MarketingExpenseDto {
  @ApiProperty() id: number;
  @ApiProperty() campaign: string;
  @ApiProperty() channel: string;
  @ApiProperty() amount: number;
  @ApiProperty({ example: '2026-11-01' }) startDate: string;
  @ApiProperty({ example: '2026-11-30' }) endDate: string;
  @ApiProperty({ nullable: true, type: Number }) branchId: number | null;
  @ApiProperty({ nullable: true, type: String }) branchName: string | null;
}
