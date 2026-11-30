import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { cardBrand, cardDigits, cardError, fullYear, passwordError } from '@zarape/shared';
import bcrypt from 'bcryptjs';
import { INVALID_CREDENTIALS } from '../auth/auth.service.js';
import type { CustomerSession } from '../auth/session.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { CardDto } from '../payments/dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CustomerDto, CustomerSessionDto, RecoverPasswordDto, RegisterCustomerDto, UpdateCustomerDto } from './dto.js';

const WITH_PAYMENT = { paymentMethod: true } as const;
type CustomerRow = Prisma.CustomerGetPayload<{ include: typeof WITH_PAYMENT }>;

/** Hash de relleno: se compara aunque el usuario no exista, así tarda lo mismo. */
const DUMMY_HASH = bcrypt.hashSync('dummy-unused', 10);
const HASH_ROUNDS = 10;

function toDto(customer: CustomerRow): CustomerDto {
  const { id: _id, customerId: _customerId, ...paymentMethod } = customer.paymentMethod!;
  return {
    id: customer.id,
    username: customer.username,
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone,
    paymentMethod,
  };
}

/** De la tarjeta solo se guarda titular, marca, últimos 4 y vencimiento (nunca número completo ni CVV). */
function storedCard(card: CardDto) {
  const error = cardError(card);
  if (error) throw new BadRequestException([error]);
  const digits = cardDigits(card.number);
  return {
    holderName: card.holderName.trim(),
    brand: cardBrand(digits),
    last4: digits.slice(-4),
    expMonth: card.expMonth,
    expYear: fullYear(card.expYear),
  };
}

function ensurePassword(password: string): void {
  const error = passwordError(password);
  if (error) throw new BadRequestException([error]);
}

/** Clientes del drive thru: registro, login, perfil y baja (RF16, RF17). */
@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** RF17: registro con acceso, datos personales, medio de pago y su dirección. */
  async register(dto: RegisterCustomerDto): Promise<CustomerSessionDto> {
    ensurePassword(dto.password);
    const card = storedCard(dto.card);
    await this.ensureUsernameFree(dto.username);

    const customer = await this.prisma.customer.create({
      data: {
        username: dto.username,
        passwordHash: await bcrypt.hash(dto.password, HASH_ROUNDS),
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        paymentMethod: { create: { ...card, ...dto.address } },
      },
      include: WITH_PAYMENT,
    });
    return this.session(customer);
  }

  /** RF16: login. Solo clientes ACTIVE; el mensaje no dice qué dato falló. */
  async login(username: string, password: string): Promise<CustomerSessionDto> {
    const customer = await this.prisma.customer.findUnique({
      where: { username: username.trim() },
      include: WITH_PAYMENT,
    });
    const matches = await bcrypt.compare(password, customer?.passwordHash ?? DUMMY_HASH);
    if (!customer || !matches || customer.status !== 'ACTIVE') throw new UnauthorizedException(INVALID_CREDENTIALS);
    return this.session(customer);
  }

  /**
   * RF16: recordar contraseña. El perfil no tiene correo, así que la identidad se confirma con
   * usuario, teléfono y últimos 4 de la tarjeta. El mensaje no dice cuál dato no coincidió.
   */
  async recoverPassword(dto: RecoverPasswordDto): Promise<{ message: string }> {
    ensurePassword(dto.newPassword);
    const customer = await this.prisma.customer.findUnique({ where: { username: dto.username }, include: WITH_PAYMENT });
    const matches =
      customer?.status === 'ACTIVE' && customer.phone === dto.phone && customer.paymentMethod?.last4 === dto.last4;
    if (!customer || !matches) throw new UnauthorizedException('Los datos no coinciden con tu perfil.');

    await this.prisma.customer.update({
      where: { id: customer.id },
      data: { passwordHash: await bcrypt.hash(dto.newPassword, HASH_ROUNDS) },
    });
    return { message: 'Listo. Entra con tu contraseña nueva.' };
  }

  async me(id: number): Promise<CustomerDto> {
    return toDto(await this.active(id));
  }

  /** RDF1701: se modifica todo excepto el ID. */
  async update(id: number, dto: UpdateCustomerDto): Promise<CustomerDto> {
    const current = await this.active(id);
    if (dto.password !== undefined) ensurePassword(dto.password);
    if (dto.username !== undefined && dto.username !== current.username) await this.ensureUsernameFree(dto.username);
    const card = dto.card ? storedCard(dto.card) : undefined;

    const customer = await this.prisma.customer.update({
      where: { id },
      data: {
        username: dto.username,
        passwordHash: dto.password === undefined ? undefined : await bcrypt.hash(dto.password, HASH_ROUNDS),
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        paymentMethod: card || dto.address ? { update: { ...card, ...dto.address } } : undefined,
      },
      include: WITH_PAYMENT,
    });
    return toDto(customer);
  }

  /** RDF1702: el perfil nunca se borra; el cliente se da de baja y solo cambia el estatus. */
  async deactivate(id: number): Promise<{ message: string }> {
    await this.active(id);
    await this.prisma.customer.update({ where: { id }, data: { status: 'INACTIVE' } });
    return { message: 'Tu cuenta quedó dada de baja.' };
  }

  /** El JWT dura horas: cada petición confirma que el cliente sigue activo. */
  async active(id: number): Promise<CustomerRow> {
    const customer = await this.prisma.customer.findUnique({ where: { id }, include: WITH_PAYMENT });
    if (customer?.status !== 'ACTIVE') throw new UnauthorizedException('Tu sesión expiró. Vuelve a entrar.');
    return customer;
  }

  private async ensureUsernameFree(username: string): Promise<void> {
    const taken = await this.prisma.customer.findUnique({ where: { username }, select: { id: true } });
    if (taken) throw new ConflictException('Ese usuario ya está ocupado. Prueba con otro.');
  }

  private async session(customer: CustomerRow): Promise<CustomerSessionDto> {
    const session: CustomerSession = { sub: customer.id, username: customer.username, kind: 'CUSTOMER' };
    return { token: await this.jwt.signAsync(session), customer: toDto(customer) };
  }
}
