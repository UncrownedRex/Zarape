import { Body, Controller, Delete, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentSession, CustomerOnly, Public } from '../auth/decorators.js';
import { LoginDto } from '../auth/dto.js';
import type { CustomerSession } from '../auth/session.js';
import { CustomersService } from './customers.service.js';
import { CustomerDto, CustomerSessionDto, RecoverPasswordDto, RegisterCustomerDto, UpdateCustomerDto } from './dto.js';

/** Cliente del drive thru (RF16, RF17). Registro, login y recuperación son públicos; el perfil es del cliente. */
@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Registrarse (RF17). Responde con la sesión iniciada.' })
  @ApiOkResponse({ type: CustomerSessionDto })
  register(@Body() dto: RegisterCustomerDto): Promise<CustomerSessionDto> {
    return this.customers.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login del cliente (RF16)' })
  @ApiOkResponse({ type: CustomerSessionDto })
  @ApiUnauthorizedResponse({ description: 'Usuario o contraseña incorrectos.' })
  login(@Body() dto: LoginDto): Promise<CustomerSessionDto> {
    return this.customers.login(dto.username, dto.password);
  }

  @Public()
  @Post('password-recovery')
  @HttpCode(200)
  @ApiOperation({ summary: 'Recordar contraseña (RF16): confirma usuario, teléfono y últimos 4 de la tarjeta' })
  recoverPassword(@Body() dto: RecoverPasswordDto): Promise<{ message: string }> {
    return this.customers.recoverPassword(dto);
  }

  @CustomerOnly()
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil del cliente (RF17)' })
  @ApiOkResponse({ type: CustomerDto })
  me(@CurrentSession() session: CustomerSession): Promise<CustomerDto> {
    return this.customers.me(session.sub);
  }

  @CustomerOnly()
  @Patch('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Modificar el perfil, todo excepto el ID (RDF1701)' })
  @ApiOkResponse({ type: CustomerDto })
  update(@CurrentSession() session: CustomerSession, @Body() dto: UpdateCustomerDto): Promise<CustomerDto> {
    return this.customers.update(session.sub, dto);
  }

  @CustomerOnly()
  @Delete('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Darse de baja: el perfil no se borra, pasa a INACTIVE (RDF1702)' })
  deactivate(@CurrentSession() session: CustomerSession): Promise<{ message: string }> {
    return this.customers.deactivate(session.sub);
  }
}
