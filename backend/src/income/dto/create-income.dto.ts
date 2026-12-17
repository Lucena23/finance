import { IncomeType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

/**
 * CreateIncomeDto — payload de criação de uma receita.
 * Valores monetários em centavos (Int — RN-04 / §8.2).
 */
export class CreateIncomeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(IncomeType)
  type!: IncomeType;

  /** Valor total em centavos (Int). */
  @Type(() => Number)
  @IsInt({ message: 'totalAmount deve ser um inteiro em centavos.' })
  @Min(1, { message: 'totalAmount deve ser maior que zero.' })
  totalAmount!: number;

  @IsUUID('4', { message: 'categoryId deve ser um UUID válido.' })
  categoryId!: string;

  /** Data prevista de recebimento (YYYY-MM-DD / ISO 8601). */
  @IsISO8601(
    { strict: true },
    { message: 'dueDate deve estar no formato ISO 8601.' },
  )
  dueDate!: string;

  /** Quantidade de parcelas para receitas INSTALLMENT (2 a 120). */
  @ValidateIf((dto: CreateIncomeDto) => dto.type === IncomeType.INSTALLMENT)
  @Type(() => Number)
  @IsInt({ message: 'totalInstallments deve ser um inteiro.' })
  @Min(2, { message: 'totalInstallments deve ser no mínimo 2.' })
  @Max(120, { message: 'totalInstallments deve ser no máximo 120.' })
  totalInstallments?: number;

  /** Se true em receita SINGLE, já cria o item marcado como recebido hoje. */
  @IsOptional()
  @IsBoolean({ message: 'markAsReceived deve ser booleano.' })
  markAsReceived?: boolean;
}
