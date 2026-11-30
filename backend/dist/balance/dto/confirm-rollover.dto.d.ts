import { RolloverAction } from '@prisma/client';
export declare class ConfirmRolloverDto {
    action: RolloverAction;
    customBalance?: number;
    month?: number;
    year?: number;
}
