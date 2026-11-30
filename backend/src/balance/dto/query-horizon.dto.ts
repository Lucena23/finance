import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * QueryHorizonDto — quantidade de meses futuros a projetar no Horizonte de Saldos.
 */
export class QueryHorizonDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  months?: number;
}
