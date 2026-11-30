import { RolloverAction } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

/**
 * ConfirmRolloverDto — decisão do usuário na virada de mês (manter, ajustar ou zerar).
 */
export class ConfirmRolloverDto {
  @IsEnum(RolloverAction, {
    message: 'action deve ser CARRY_OVER, ADJUST ou RESET.',
  })
  action!: RolloverAction;

  /** Saldo inicial informado manualmente em centavos quando action === ADJUST. */
  @ValidateIf((dto: ConfirmRolloverDto) => dto.action === RolloverAction.ADJUST)
  @Type(() => Number)
  @IsInt({ message: 'customBalance deve ser um inteiro em centavos.' })
  customBalance?: number;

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
}
