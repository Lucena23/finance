import { CategoryType } from '@prisma/client';
export declare class CreateCategoryDto {
    name: string;
    color: string;
    icon: string;
    type?: CategoryType;
}
