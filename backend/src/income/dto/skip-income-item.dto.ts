import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SkipIncomeItemDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
