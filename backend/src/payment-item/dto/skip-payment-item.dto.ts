import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SkipPaymentItemDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
