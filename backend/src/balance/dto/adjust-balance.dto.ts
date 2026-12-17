import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * AdjustBalanceDto — ajuste manual livre do saldo atual (com auditoria de membro).
 */
export class AdjustBalanceDto {
  /** Novo saldo real desejado em centavos (Int; aceita negativo, zero ou positivo). */
  @Type(() => Number)
  @IsInt({ message: 'newBalance deve ser um inteiro em centavos.' })
  newBalance!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
