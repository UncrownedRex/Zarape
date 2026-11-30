import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators.js';
import { DeletionResult } from '../common/deletion.js';
import { DashboardService } from './dashboard.service.js';
import {
  CreateMarketingExpenseDto,
  DashboardDto,
  DashboardQueryDto,
  MarketingExpenseDto,
  MarketingExpenseQueryDto,
  UpdateMarketingExpenseDto,
} from './dto.js';

/** Dashboard de administración y gastos de mercadeo. Solo ADMIN. */
@ApiTags('dashboard')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller()
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Indicadores de ventas, canales, productos, operación, clientes y mercadeo' })
  @ApiOkResponse({ type: DashboardDto })
  summary(@Query() query: DashboardQueryDto): Promise<DashboardDto> {
    return this.dashboard.summary(query);
  }

  @Get('marketing-expenses')
  @ApiOperation({ summary: 'Gastos de mercadeo, por campaña o medio' })
  @ApiOkResponse({ type: [MarketingExpenseDto] })
  expenses(@Query() query: MarketingExpenseQueryDto): Promise<MarketingExpenseDto[]> {
    return this.dashboard.expenses(query.text);
  }

  @Post('marketing-expenses')
  @ApiOkResponse({ type: MarketingExpenseDto })
  createExpense(@Body() dto: CreateMarketingExpenseDto): Promise<MarketingExpenseDto> {
    return this.dashboard.createExpense(dto);
  }

  @Patch('marketing-expenses/:id')
  @ApiOkResponse({ type: MarketingExpenseDto })
  updateExpense(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMarketingExpenseDto,
  ): Promise<MarketingExpenseDto> {
    return this.dashboard.updateExpense(id, dto);
  }

  @Delete('marketing-expenses/:id')
  @ApiOkResponse({ type: DeletionResult })
  removeExpense(@Param('id', ParseIntPipe) id: number): Promise<DeletionResult> {
    return this.dashboard.removeExpense(id);
  }
}
