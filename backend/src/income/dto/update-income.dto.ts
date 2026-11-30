import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * UpdateIncomeDto — atualização parcial de uma receita.
 */
export class UpdateIncomeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID('4', { message: 'categoryId deve ser um UUID válido.' })
  categoryId?: string;

  /** Novo valor base em centavos (Int). Reflete em itens PENDING. */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'totalAmount deve ser um inteiro em centavos.' })
  @Min(1, { message: 'totalAmount deve ser maior que zero.' })
  totalAmount?: number;
}
