import { Type } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * ReceiveIncomeItemDto — confirmação de recebimento de uma receita.
 */
export class ReceiveIncomeItemDto {
  /** Valor efetivamente recebido em centavos (Int). */
  @Type(() => Number)
  @IsInt({ message: 'receivedAmount deve ser um inteiro em centavos.' })
  @Min(1, { message: 'receivedAmount deve ser maior que zero.' })
  receivedAmount!: number;

  @IsOptional()
  @IsISO8601(
    { strict: true },
    { message: 'receivedAt deve estar no formato ISO 8601.' },
  )
  receivedAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
