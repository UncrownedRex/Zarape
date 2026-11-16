import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { Trim } from '../common/query.js';
import { CardDto } from '../payments/dto.js';

const USERNAME = /^[\w.-]{3,40}$/;
const USERNAME_MESSAGE = 'El usuario lleva de 3 a 40 letras, números, punto, guion o guion bajo, sin espacios.';
const PHONE = /^\d{10}$/;
const PHONE_MESSAGE = 'El teléfono lleva 10 dígitos.';

/** RF17: dirección del medio de pago. */
export class BillingAddressDto {
  @ApiProperty({ example: 'Blvd. Adolfo López Mateos 1234' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe la calle y el número.' })
  @MaxLength(120)
  streetAddress: string;

  @ApiProperty({ example: 'Centro' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe la colonia.' })
  @MaxLength(80)
  neighborhood: string;

  @ApiProperty({ example: 'León' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe la ciudad.' })
  @MaxLength(80)
  city: string;

  @ApiProperty({ example: 'Guanajuato' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe el estado.' })
  @MaxLength(80)
  state: string;

  @ApiProperty({ example: '37000' })
  @Trim()
  @IsString()
  @Matches(/^\d{5}$/, { message: 'El código postal lleva 5 dígitos.' })
  postalCode: string;
}

/** RF17: registro. Todo es obligatorio; el ID lo pone el sistema. */
export class RegisterCustomerDto {
  @ApiProperty({ example: 'ana.lopez' })
  @Trim()
  @IsString()
  @Matches(USERNAME, { message: USERNAME_MESSAGE })
  username: string;

  @ApiProperty({ example: 'Ab3*cdEf9_gH', description: '12 caracteres; reglas en `passwordError` de @zarape/shared.' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu contraseña.' })
  @MaxLength(100)
  password: string;

  @ApiProperty({ example: 'Ana' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu nombre.' })
  @MaxLength(60)
  firstName: string;

  @ApiProperty({ example: 'López Ramírez' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe tus apellidos.' })
  @MaxLength(80)
  lastName: string;

  @ApiProperty({ example: '4771234567' })
  @Trim()
  @IsString()
  @Matches(PHONE, { message: PHONE_MESSAGE })
  phone: string;

  @ApiProperty({ type: CardDto, description: 'Se valida; solo se guardan titular, marca, últimos 4 y vencimiento.' })
  @ValidateNested()
  @Type(() => CardDto)
  card: CardDto;

  @ApiProperty({ type: BillingAddressDto })
  @ValidateNested()
  @Type(() => BillingAddressDto)
  address: BillingAddressDto;
}

/** RDF1701: se modifica todo excepto el ID. Solo llega lo que cambia. */
export class UpdateCustomerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @Matches(USERNAME, { message: USERNAME_MESSAGE })
  username?: string;

  @ApiPropertyOptional({ description: 'Contraseña nueva (mismas reglas que al registrarse).' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  password?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu nombre.' })
  @MaxLength(60)
  firstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe tus apellidos.' })
  @MaxLength(80)
  lastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @Matches(PHONE, { message: PHONE_MESSAGE })
  phone?: string;

  @ApiPropertyOptional({ type: CardDto, description: 'Tarjeta nueva completa; reemplaza a la guardada.' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CardDto)
  card?: CardDto;

  @ApiPropertyOptional({ type: BillingAddressDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => BillingAddressDto)
  address?: BillingAddressDto;
}

/** RF16: "recordar contraseña". Sin correo en el perfil, la identidad se confirma con datos del perfil. */
export class RecoverPasswordDto {
  @ApiProperty()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu usuario.' })
  @MaxLength(40)
  username: string;

  @ApiProperty({ example: '4771234567' })
  @Trim()
  @IsString()
  @Matches(PHONE, { message: PHONE_MESSAGE })
  phone: string;

  @ApiProperty({ example: '4242', description: 'Últimos 4 dígitos de la tarjeta guardada.' })
  @Trim()
  @IsString()
  @Matches(/^\d{4}$/, { message: 'Escribe los últimos 4 dígitos de tu tarjeta.' })
  last4: string;

  @ApiProperty({ example: 'Ab3*cdEf9_gH' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu contraseña nueva.' })
  @MaxLength(100)
  newPassword: string;
}

/** RF17: medio de pago guardado. Sin número completo ni CVV. */
export class PaymentMethodDto {
  @ApiProperty() holderName: string;
  @ApiProperty() brand: string;
  @ApiProperty({ example: '4242' }) last4: string;
  @ApiProperty() expMonth: number;
  @ApiProperty() expYear: number;
  @ApiProperty() streetAddress: string;
  @ApiProperty() neighborhood: string;
  @ApiProperty() city: string;
  @ApiProperty() state: string;
  @ApiProperty() postalCode: string;
}

export class CustomerDto {
  @ApiProperty() id: number;
  @ApiProperty() username: string;
  @ApiProperty() firstName: string;
  @ApiProperty() lastName: string;
  @ApiProperty() phone: string;
  @ApiProperty({ type: PaymentMethodDto }) paymentMethod: PaymentMethodDto;
}

export class CustomerSessionDto {
  @ApiProperty({ description: 'JWT para el encabezado Authorization: Bearer.' })
  token: string;

  @ApiProperty({ type: CustomerDto })
  customer: CustomerDto;
}
