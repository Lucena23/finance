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
 * UpdateIncomeItemDto — ajuste fino de valor previsto, data ou observação
 * de um IncomeItem PENDING.
 */
export class UpdateIncomeItemDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'expectedAmount deve ser um inteiro em centavos.' })
  @Min(1, { message: 'expectedAmount deve ser maior que zero.' })
  expectedAmount?: number;

  @IsOptional()
  @IsISO8601(
    { strict: true },
    { message: 'dueDate deve estar no formato ISO 8601.' },
  )
  dueDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
